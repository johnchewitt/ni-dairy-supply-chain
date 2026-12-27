import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import type FeatureLayerView from '@arcgis/core/views/layers/FeatureLayerView.js';
import type Point from '@arcgis/core/geometry/Point.js';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors } from './errors';

type Row = [string, number, number, string, string, number, number, number, string, number | null];
const rows = JSON.parse(readFileSync('public/data/farms.json', 'utf8')).rows as Row[];
const count = (n: number) => n.toLocaleString('en-GB');
const omagh = rows.filter((r) => r[8] === 'Omagh');
type Site = { name: string; lat: number; lon: number };
const omaghSite = (JSON.parse(readFileSync('public/data/processors.json', 'utf8')) as { sites: Site[] }[])
  .flatMap((p) => p.sites).find((s) => s.name === 'Omagh')!;

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3050');
}

/** How many farms the map itself is showing. */
const onMap = (page: Page) =>
  page.evaluate(async () => {
    const view = window.__demoView!;
    const layer = view.map!.layers.find((l) => l.title === 'Dairy farms (synthetic)')!;
    const layerView = (await view.whenLayerView(layer)) as unknown as FeatureLayerView;
    const grouped = (layer as unknown as { featureReduction: unknown }).featureReduction;
    // Zoomed in past 1:300,000 nothing is grouped, whatever the tick box says.
    if (!grouped || view.scale < 300_000) // Ask the layer with the view's filter: the view alone only counts farms in the part on screen.
    return (layer as unknown as FeatureLayer).queryFeatureCount(layerView.filter ? layerView.filter.createQuery() : undefined);
    const { features } = await layerView.queryAggregates();
    return features.reduce((sum, f) => sum + Number(f.attributes.farm_total), 0);
  });

/** The card, the legend and the map must all say the same number. */
async function agree(page: Page, farms: number) {
  await expect(page.getByTestId('kpi-farms').locator('strong')).toHaveText(count(farms));
  await expect.poll(async () => (await page.getByTestId('legend').locator('b').allTextContents()).reduce((a, t) => a + Number(t.replace(/,/g, '')), 0)).toBe(farms);
  await expect.poll(() => onMap(page)).toBe(farms);
}

const processor = (page: Page, name: string) => page.getByTestId('panel-filters').locator('calcite-label').filter({ has: page.getByText(name, { exact: true }) });
const choose = (page: Page, testid: string, value: string) =>
  page.getByTestId(testid).evaluate((el, v) => {
    const select = el.shadowRoot!.querySelector('select')!;
    select.value = v;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);

test('filters change the cards, legend and map together, grouped or not', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await agree(page, 3050);
  await processor(page, 'Dale Farm').click();
  const dale = rows.filter((r) => r[7] === 1);
  await agree(page, dale.length);
  await expect(page.getByTestId('kpi-cows').locator('strong')).toHaveText(count(dale.reduce((a, r) => a + r[5], 0)));
  await choose(page, 'herd-select', 'xlarge');
  const big = dale.filter((r) => r[5] >= 200);
  await agree(page, big.length);
  await page.getByLabel('Group farms').uncheck();
  await agree(page, big.length);
  await page.getByTestId('panel-filters').getByText('Council district').click();
  await processor(page, 'Mid Ulster').click();
  await agree(page, big.filter((r) => r[3] === 'Mid Ulster').length);
  await page.getByTestId('clear-all').click();
  await agree(page, 3050);
  await expect(page.getByTestId('herd-select')).toHaveJSProperty('value', '');
  await expect(processor(page, 'Dale Farm').locator('calcite-checkbox')).toHaveJSProperty('checked', false);
  expect(errors).toEqual([]);
});

test('no matches: every surface says so and offers the way back', async ({ page }) => {
  await open(page);
  await processor(page, 'Other/direct').click();
  await page.getByTestId('panel-filters').getByText('Council district').click();
  await page.getByTestId('panel-filters').getByText('DVO area').click();
  // The first district and DVO area with no Other/direct farm in both.
  const other = rows.filter((r) => r[7] === 6);
  const names = (i: 3 | 4) => [...new Set(rows.map((r) => r[i]))].sort();
  const [lgd, dvo] = names(3).flatMap((l) => names(4).map((d) => [l, d] as const)).find(([l, d]) => !other.some((r) => r[3] === l && r[4] === d))!;
  await processor(page, lgd).click();
  await processor(page, dvo).click();
  await agree(page, 0);
  await expect(page.getByTestId('summary')).toContainText('No farms match');
  await expect(page.getByTestId('panel-insights')).toContainText('No farms match');
  await page.getByTestId('summary').getByRole('button', { name: 'Clear filters' }).click();
  await agree(page, 3050);
});

test('choosing a site on the map lists its farms, and a row goes to the farm', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  const point = await page.evaluate(async ({ lon, lat }) => {
    const view = window.__demoView!;
    await view.goTo({ center: [lon, lat], scale: 150_000 }, { animate: false });
    const screen = view.toScreen(view.center as Point)!;
    const box = view.container!.getBoundingClientRect();
    return { x: box.x + screen.x, y: box.y + screen.y };
  }, omaghSite);
  await expect(async () => {
    await page.mouse.click(point.x, point.y);
    await expect(page.getByTestId('summary')).toContainText('Omagh', { timeout: 3000 });
  }).toPass();
  await agree(page, omagh.length);
  await expect(page.getByTestId('site-select')).toHaveJSProperty('value', 'Omagh');
  await expect(page.getByTestId('supplier-totals')).toContainText(`${count(omagh.length)} farms · ${count(omagh.reduce((a, r) => a + r[5], 0))} cows`);
  await page.getByLabel('Sort by').selectOption('herd');
  const largest = [...omagh].sort((a, b) => b[5] - a[5] || a[0].localeCompare(b[0]))[0]!;
  const first = page.getByTestId('supplier-rows').getByRole('button').first();
  await expect(first).toContainText(largest[0]);
  await first.click();
  await expect(page.getByText(`${largest[0]} (synthetic)`).first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__demoView!.zoom)).toBeCloseTo(15);
  await page.getByLabel('Search by farm ID or district').fill('zzz');
  await expect(page.getByTestId('panel-insights')).toContainText('No farm matches');
  expect(errors).toEqual([]);
});

test('the supplier view works on a phone', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, 390);
  await page.getByTestId('toggle-filters').click();
  await choose(page, 'site-select', 'Magheralin');
  const site = rows.filter((r) => r[8] === 'Magheralin');
  await page.getByTestId('close-filters').click();
  await agree(page, site.length);
  await page.getByTestId('summary').getByRole('button', { name: 'View list' }).click();
  await expect(page.getByTestId('supplier-totals')).toContainText(`${count(site.length)} farms`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.getByTestId('supplier-rows').getByRole('button').first().click();
  await expect(page.getByTestId('panel-insights')).toBeHidden();
  await expect(page.getByText(`${site.map((r) => r[0]).sort()[0]} (synthetic)`).first()).toBeVisible();
  expect(errors).toEqual([]);
});
