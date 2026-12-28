import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import type FeatureLayerView from '@arcgis/core/views/layers/FeatureLayerView.js';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors } from './errors';

// Expected figures are worked out here from the data file, not with the app's own engine.
type Row = [string, number, number, string, string, number, number, number, string, number | null, number, number];
const rows = JSON.parse(readFileSync('public/data/farms.json', 'utf8')).rows as Row[];
const litres = (set: Row[]) => set.reduce((a, r) => a + r[6], 0);
const count = (n: number) => n.toLocaleString('en-GB');
const millions = (n: number) => `${(n / 1e6).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}m litres`;
const pct = (part: number, whole: number) => `${((part / whole) * 100).toFixed(1)}%`;

const SITE = 'Pennybridge, Ballymena';
const atSite = rows.filter((r) => r[8] === SITE);
const inCorridor = rows.filter((r) => r[11] === 2);
const inArea = rows.filter((r) => r[4] === 'Newtownards');

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3048');
}

const herdSize = (page: Page, value: string) =>
  page.getByTestId('herd-select').evaluate((el, v) => {
    const select = el.shadowRoot!.querySelector('select')!;
    select.value = v;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);

async function choose(page: Page, kind: 'Site closed' | 'Flood' | 'TB area', target: string) {
  await page.getByTestId('panel-insights').getByRole('button', { name: kind }).click();
  await page.getByTestId('panel-insights').getByRole('combobox').selectOption(target);
}

const openScenarios = async (page: Page) => {
  await page.getByTestId('nav-scenarios').click();
  await expect(page.getByTestId('panel-insights').getByRole('button', { name: 'Site closed' })).toBeVisible();
};

/** What the farm layer is doing: which farms glow, and whether farms are grouped. */
const mapState = (page: Page) =>
  page.evaluate(async () => {
    const view = window.__demoView!;
    const layer = view.map!.layers.find((l) => l.title === 'Dairy farms (synthetic)') as unknown as FeatureLayer;
    const layerView = (await view.whenLayerView(layer as never)) as unknown as FeatureLayerView;
    const effect = layerView.featureEffect;
    return {
      glowing: effect?.filter?.objectIds?.length ?? null,
      where: effect?.filter?.where ?? null,
      grouped: Boolean(layer.featureReduction),
      closed: view.map!.layers.some((l) => l.title === 'Closed site'),
    };
  });

/** Opens one farm's popup, as clicking it would. */
const popUp = (page: Page, id: string) =>
  page.evaluate(async (farm) => {
    const view = window.__demoView!;
    const layer = view.map!.layers.find((l) => l.title === 'Dairy farms (synthetic)') as unknown as FeatureLayer;
    const { features } = await layer.queryFeatures({ where: `id = '${farm}'`, outFields: ['*'], returnGeometry: true });
    await view.closePopup();
    await view.openPopup({ features, location: features[0]!.geometry as never });
  }, id);

test('a site closure shows the same figures everywhere, and clearing it restores the map', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await openScenarios(page);
  await choose(page, 'Site closed', SITE);

  await expect(page.getByTestId('impact-litres')).toHaveText(millions(litres(atSite)));
  await expect(page.getByTestId('impact-farms')).toHaveText(count(atSite.length));
  await expect(page.getByTestId('impact-pct-all')).toHaveText(pct(litres(atSite), litres(rows)));
  await expect(page.getByTestId('kpi-risk')).toContainText(pct(litres(atSite), litres(rows)));
  await expect(page.getByTestId('scenario-summary')).toContainText(pct(litres(atSite), litres(rows)));
  await expect(page.getByTestId('impact-chart').locator('canvas')).toBeVisible();
  await expect.poll(() => mapState(page)).toEqual({ glowing: atSite.length, where: null, grouped: false, closed: true });
  await expect(page.getByRole('checkbox', { name: 'Group farms' })).toBeDisabled();

  // The popup of an affected farm and of an unaffected one.
  const other = rows.find((r) => r[8] === 'Omagh')!;
  for (const [farm, text] of [[atSite[0]!, `At risk, with ${count(atSite.length - 1)} other farms`], [other, 'Not affected']] as const) {
    await popUp(page, farm[0]);
    await expect(page.locator('dd', { hasText: text })).toBeVisible();
  }

  await page.getByTestId('scenario-summary').getByRole('button', { name: 'Clear scenario' }).click();
  await expect.poll(() => mapState(page)).toEqual({ glowing: null, where: null, grouped: true, closed: false });
  await expect(page.getByTestId('kpi-risk')).toContainText('No scenario chosen');
  await expect(page.getByTestId('scenario-summary')).toBeHidden();
  expect(errors).toEqual([]);
});

test('flood and TB scenarios give their own figures and say what they mean', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await openScenarios(page);
  await choose(page, 'Flood', '2');
  await expect(page.getByTestId('impact-litres')).toHaveText(millions(litres(inCorridor)));
  await expect(page.getByTestId('impact-farms')).toHaveText(count(inCorridor.length));
  await expect(page.getByTestId('impact')).toContainText('not a flood map');
  await expect.poll(async () => (await mapState(page)).glowing).toBe(inCorridor.length);

  await choose(page, 'TB area', 'Newtownards');
  await expect(page.getByTestId('impact-litres')).toHaveText(millions(litres(inArea)));
  await expect(page.getByTestId('kpi-risk')).toContainText('In TB area');
  await expect(page.getByTestId('impact')).toContainText('This milk is not lost');
  await expect(page.getByTestId('impact')).toContainText(`about ${count(Math.round(inArea.reduce((a, r) => a + r[10] / 100, 0)))} of these farms`);
  await expect.poll(() => mapState(page)).toMatchObject({ glowing: inArea.length, closed: false });
  expect(errors).toEqual([]);
});

test('filters decide which farms a scenario counts, and highlighting narrows what glows', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await openScenarios(page);
  await choose(page, 'Flood', '1');
  const flooded = rows.filter((r) => r[11] === 1);
  const dale = flooded.filter((r) => r[7] === 1);

  await page.getByTestId('legend').getByRole('button', { name: /Dale Farm/ }).click();
  await expect.poll(async () => (await mapState(page)).glowing).toBe(dale.length);
  // Highlighting changes what glows, not the figures.
  await expect(page.getByTestId('impact-farms')).toHaveText(count(flooded.length));
  await page.getByTestId('legend').getByRole('button', { name: /Dale Farm/ }).click();

  await herdSize(page, 'xlarge');
  const big = rows.filter((r) => r[5] >= 200);
  const hit = big.filter((r) => r[11] === 1);
  await expect(page.getByTestId('impact-farms')).toHaveText(count(hit.length));
  await expect(page.getByTestId('impact-pct-shown')).toHaveText(pct(litres(hit), litres(big)));
  await expect(page.getByTestId('impact-pct-all')).toHaveText(pct(litres(hit), litres(rows)));
  await expect(page.getByTestId('kpi-risk')).toContainText(pct(litres(hit), litres(big)));
  expect(errors).toEqual([]);
});

test('a scenario that touches nothing shown says so, and rapid switching settles on the last choice', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await openScenarios(page);
  await choose(page, 'Site closed', 'Omagh');
  await choose(page, 'Flood', '3');
  await choose(page, 'TB area', 'Omagh');
  await choose(page, 'Site closed', 'Artigarvan');
  await choose(page, 'Site closed', SITE);
  await expect.poll(() => mapState(page)).toEqual({ glowing: atSite.length, where: null, grouped: false, closed: true });

  // Show only Strathroy's farms, none of which supply that site.
  await page.getByTestId('panel-filters').locator('calcite-label', { hasText: 'Strathroy Dairy' }).click();
  await expect(page.getByTestId('panel-insights')).toContainText('No farms affected');
  await expect(page.getByTestId('kpi-risk')).toContainText('0.0%');
  await expect.poll(() => mapState(page)).toMatchObject({ glowing: null, where: '1=0' });
  await page.getByTestId('panel-insights').getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByTestId('impact-farms')).toHaveText(count(atSite.length));

  await page.getByTestId('panel-insights').getByRole('button', { name: 'Clear scenario' }).click();
  await expect.poll(() => mapState(page)).toEqual({ glowing: null, where: null, grouped: true, closed: false });
  expect(errors).toEqual([]);
});

test('on a phone the scenario can be chosen, seen on the map and cleared', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, 390);
  await openScenarios(page);
  await choose(page, 'Site closed', SITE);
  await page.getByRole('button', { name: 'Show on map' }).click();
  await expect(page.getByTestId('panel-insights')).toBeHidden();
  await expect(page.getByTestId('scenario-summary')).toBeInViewport();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.getByTestId('scenario-summary').getByRole('button', { name: 'Details' }).click();
  await expect(page.getByTestId('impact-farms')).toHaveText(count(atSite.length));
  expect(errors).toEqual([]);
});
