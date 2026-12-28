import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors } from './errors';

// Expected figures are worked out here from the data files, not with the app's own code.
const json = (name: string) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'));
const assumptions = json('assumptions.json') as { tb_period: string; tb_incidence_by_dvo: Record<string, { pct: number }> } & Record<string, unknown>;
const series = json('milk_series.json') as { price_ppl: number[]; production_m_litres: number[]; outlook_note: string };
const provenance = json('provenance.json') as { datasets: { name: string }[] };
const farms = json('farms.json').rows as [string, number, number, string, string, ...unknown[]][];

/** Farms in each TB class: up to 9%, up to 11%, up to 13%, over. */
const classCounts = [0, 0, 0, 0];
for (const farm of farms) {
  const pct = assumptions.tb_incidence_by_dvo[farm[4]]!.pct;
  classCounts[pct <= 9 ? 0 : pct <= 11 ? 1 : pct <= 13 ? 2 : 3]!++;
}

async function open(page: Page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3048');
}

const mapState = (page: Page) =>
  page.evaluate(() => {
    const view = window.__demoView!;
    const layers = view.map!.layers.toArray();
    const farm = layers.find((l) => l.title === 'Dairy farms (synthetic)') as unknown as FeatureLayer;
    return {
      layers: layers.map((l) => l.id).join(),
      renderer: farm.renderer!.type,
      grouped: Boolean(farm.featureReduction),
      sites: layers.filter((l) => String(l.title).startsWith('Processor site')).map((l) => l.visible),
    };
  });

test('switching views swaps the colours and the key on the same layers', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  const chain = await mapState(page);
  expect(chain).toMatchObject({ renderer: 'unique-value', grouped: true, sites: [true, true] });

  for (let i = 0; i < 3; i++) {
    await page.getByTestId('view-tb').press('Enter');
    await expect.poll(() => mapState(page)).toEqual({ layers: chain.layers, renderer: 'class-breaks', grouped: false, sites: [false, false] });
    await expect(page.getByTestId('legend')).toBeHidden();
    await expect(page.getByRole('checkbox', { name: 'Group farms' })).toBeDisabled();
    await page.getByTestId('view-chain').press('Enter');
    await expect.poll(() => mapState(page)).toEqual(chain);
    await expect(page.getByTestId('tb-legend')).toHaveCount(0);
  }

  await page.getByTestId('view-tb').click();
  const legend = page.getByTestId('tb-legend');
  await expect(legend.locator('li b')).toHaveText(classCounts.map((n) => n.toLocaleString('en-GB')));
  await expect(page.getByTestId('tb-note')).toContainText('not farm results');
  await expect(page.getByTestId('tb-note')).toContainText(assumptions.tb_period);

  // Each class is drawn in the colour its key shows.
  const colours = await page.evaluate(() => {
    const layer = window.__demoView!.map!.layers.find((l) => l.title === 'Dairy farms (synthetic)') as unknown as FeatureLayer;
    const infos = (layer.renderer as unknown as { classBreakInfos: { symbol: { color: { toHex(): string } } }[] }).classBreakInfos;
    const style = getComputedStyle(document.querySelector('.app-dark') ?? document.documentElement);
    return { map: infos.map((i) => i.symbol.color.toHex()), tokens: [0, 1, 2, 3].map((i) => style.getPropertyValue(`--tb-${i}`).trim()) };
  });
  expect(colours.map).toEqual(colours.tokens);
  expect(errors).toEqual([]);
});

test('the timeline shows the latest DAERA figures, with units on hover', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  const price = series.price_ppl.at(-1)!.toFixed(2);
  const litres = series.production_m_litres.at(-1)!.toFixed(1);
  await expect(page.getByTestId('timeline-latest')).toContainText(`${price}p a litre`);
  await expect(page.getByTestId('timeline-latest')).toContainText(`${litres}m litres`);

  const chart = page.getByTestId('timeline-price');
  await expect(chart.locator('canvas')).toBeVisible();
  const box = (await chart.boundingBox())!;
  await page.mouse.move(box.x + box.width - 11, box.y + box.height / 2);
  await expect(page.getByText(`Price: ${price}p a litre (provisional)`)).toBeVisible();
  await expect(page.getByText(`Raw milk: ${litres}m litres (provisional)`)).toBeVisible();

  const all = page.getByRole('button', { name: 'Since 2000' });
  await all.press('Enter');
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expect(chart).toHaveAttribute('aria-label', /Jan 2000 to/);
  await page.getByTestId('timeline-chart-toggle').press('Enter');
  await expect(chart).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('About lists every assumption and Data lists every source', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await page.getByTestId('nav-about').getByRole('button').press('Enter');
  const about = page.getByTestId('dialog-about');
  for (const key of Object.keys(assumptions)) await expect(about.locator(`[data-key="${key}"]`)).toBeAttached();
  await expect(about).toContainText(assumptions.tb_period);
  await page.keyboard.press('Escape');
  await expect(about).toHaveCount(0);
  await expect(page.getByTestId('nav-about').getByRole('button')).toBeFocused();

  await page.getByTestId('nav-data').click();
  const data = page.getByTestId('dialog-data');
  await expect(data.locator('.datasets h3')).toHaveCount(provenance.datasets.length);
  for (const d of provenance.datasets) await expect(data).toContainText(d.name);
  await expect(data.getByTestId('outlook-note')).toHaveText(series.outlook_note);
  await data.getByText('Last 13 months').click();
  await expect(data.getByTestId('months-table').locator('tbody tr')).toHaveCount(13);
  await data.getByRole('button', { name: 'Close' }).click();
  await expect(data).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('milk figures that fail to load say so, and Retry brings them back', async ({ page }) => {
  let fail = true;
  await page.route('**/data/milk_series.json', (route) => (fail ? route.fulfill({ status: 500, body: '' }) : route.continue()));
  await open(page);
  const timeline = page.getByRole('contentinfo', { name: 'Timeline' });
  await expect(timeline).toContainText('Milk price data unavailable');
  fail = false;
  await timeline.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByTestId('timeline-latest')).toBeVisible();
});

test('a phone shows the latest figures and downloads no charting code until asked', async ({ page }) => {
  const errors = collectErrors(page);
  const scripts: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('.js')) scripts.push(r.url()); });
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/');
  await expect(page.getByTestId('timeline-latest')).toBeVisible();
  await expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3048');
  expect(scripts.filter((u) => /TimelineCharts|useEChart/.test(u))).toEqual([]);
  await page.getByTestId('timeline-chart-toggle').click();
  await expect(page.getByTestId('timeline-production').locator('canvas')).toBeVisible();

  await page.getByTestId('overflow-trigger').click();
  await page.getByText('TB risk view', { exact: true }).click();
  await expect.poll(async () => (await mapState(page)).renderer).toBe('class-breaks');
  expect(errors).toEqual([]);
});
