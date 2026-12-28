import type FeatureLayer from '@arcgis/core/layers/FeatureLayer.js';
import type FeatureLayerView from '@arcgis/core/views/layers/FeatureLayerView.js';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors } from './errors';

type Row = [string, number, number, string, string, number, number, number];
const rows = JSON.parse(readFileSync('public/data/farms.json', 'utf8')).rows as Row[];
const dale = rows.filter((r) => r[7] === 1);
const daleShare = `${((dale.reduce((a, r) => a + r[6], 0) / rows.reduce((a, r) => a + r[6], 0)) * 100).toFixed(1)}%`;
const count = (n: number) => n.toLocaleString('en-GB');

async function open(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3048');
}

/** What the map is doing about the highlighted processor, for single farms and for the rings. */
const mapState = (page: Page) =>
  page.evaluate(async () => {
    const view = window.__demoView!;
    const layer = view.map!.layers.find((l) => l.title === 'Dairy farms (synthetic)') as unknown as FeatureLayer;
    const layerView = (await view.whenLayerView(layer as never)) as unknown as FeatureLayerView;
    const reduction = layer.featureReduction as unknown as { renderer: { attributes: { color: { toHex: () => string } }[] } } | null;
    const graphics = (title: string) =>
      (view.map!.layers.find((l) => l.title === title) as unknown as { graphics: { toArray: () => { visible: boolean; symbol: { size: number }; attributes: { proc: number } }[] } } | undefined)?.graphics.toArray() ?? [];
    return {
      effect: layerView.featureEffect?.filter?.where ?? null,
      ring: reduction?.renderer.attributes.map((a) => a.color.toHex()) ?? null,
      // Processors whose collection sites are drawn at full size, and whose names are shown.
      sites: [...new Set(graphics('Processor sites').filter((g) => g.symbol.size === 18).map((g) => g.attributes.proc))].sort(),
      names: [...new Set(graphics('Processor site names').filter((g) => g.visible).map((g) => g.attributes.proc))].sort(),
    };
  });

const legendName = (page: Page, name: string) => page.getByTestId('legend').getByRole('button', { name: new RegExp(`^${name}`) });
const chartsDrawn = (page: Page) => expect(page.locator('[data-testid$="-chart"][_echarts_instance_] canvas')).toHaveCount(2);

test('the key highlights one processor on the map and charts, and a second choice restores', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await chartsDrawn(page);
  await expect(page.getByTestId('share-chart')).toHaveAttribute('aria-label', new RegExp(`Dale Farm ${daleShare}`));
  await expect(page.getByTestId('herd-sub')).toHaveText(`All processors · ${count(rows.length)} farms`);
  const before = await mapState(page);
  expect(before.effect).toBeNull();

  await legendName(page, 'Dale Farm').click();
  await expect(legendName(page, 'Dale Farm')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('herd-sub')).toHaveText(`Dale Farm · ${count(dale.length)} farms`);
  await expect.poll(async () => (await mapState(page)).effect).toBe('proc = 1');
  const lit = await mapState(page);
  expect(lit.ring![1]).toBe(before.ring![1]);
  expect(new Set(lit.ring!.filter((_, i) => i !== 1)).size).toBe(1);
  expect(lit.ring![0]).not.toBe(before.ring![0]);
  // Only that processor's collection sites stay bright.
  expect(before.sites.length).toBeGreaterThan(1);
  expect(lit.sites).toEqual([1]);
  expect(lit.names.filter((p) => p !== 1)).toEqual([]);
  // A highlight is not a filter.
  await expect(page.getByTestId('kpi-farms')).toContainText(count(rows.length));

  await legendName(page, 'Dale Farm').click();
  await expect(page.getByTestId('herd-sub')).toContainText('All processors');
  await expect.poll(() => mapState(page)).toEqual(before);
  expect(errors).toEqual([]);
});

test('choosing a share bar highlights that processor, and filters re-rank the bars', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await chartsDrawn(page);
  const chart = page.getByTestId('share-chart');
  // The largest processor is the first bar.
  const box = (await chart.boundingBox())!;
  const names = async () => (await chart.getAttribute('aria-label'))!.split(': ')[1]!.split(', ');
  const first = (await names())[0]!.replace(/ [\d.]+%$/, '');
  await expect(async () => {
    await page.mouse.click(box.x + box.width * 0.45, box.y + 15);
    await expect(page.getByTestId('iso-note')).toContainText(first, { timeout: 2000 });
  }).toPass();
  await page.getByTestId('iso-note').getByRole('button', { name: 'Show all' }).click();
  await expect(page.getByTestId('iso-note')).toBeHidden();

  await page.getByTestId('panel-filters').getByText('Council district').click();
  await page.getByTestId('panel-filters').locator('calcite-label').filter({ has: page.getByText('Fermanagh and Omagh', { exact: true }) }).click();
  const local = rows.filter((r) => r[3] === 'Fermanagh and Omagh');
  const litres = new Map<number, number>();
  for (const r of local) litres.set(r[7], (litres.get(r[7]) ?? 0) + r[6]);
  const [top, value] = [...litres].sort((a, b) => b[1] - a[1])[0]!;
  const share = ((value / local.reduce((a, r) => a + r[6], 0)) * 100).toFixed(1);
  const processors = JSON.parse(readFileSync('public/data/processors.json', 'utf8')) as { name: string }[];
  await expect.poll(async () => (await names())[0]).toBe(`${processors[top]!.name} ${share}%`);
  await expect(page.getByTestId('herd-sub')).toHaveText(`All processors · ${count(local.length)} farms`);
  expect(errors).toEqual([]);
});

test('the tables give the chart figures and work from the keyboard', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await chartsDrawn(page);
  await page.getByTestId('share-table').locator('summary').press('Enter');
  const name = page.getByTestId('share-table').getByRole('button', { name: 'Dale Farm' });
  const row = page.getByTestId('share-table').getByRole('row').filter({ has: page.getByRole('button', { name: 'Dale Farm' }) });
  await expect(row).toContainText(`${count(dale.length)}`);
  await expect(row).toContainText(daleShare);
  await name.press('Enter');
  await expect(name).toHaveAttribute('aria-pressed', 'true');
  const note = page.getByTestId('iso-note');
  await expect(note).toContainText(`${count(dale.length)} farms · ${count(dale.reduce((a, r) => a + r[5], 0))} cows`);

  await page.getByTestId('herd-table').locator('summary').press('Enter');
  const step = page.getByTestId('herd-table').getByRole('row').filter({ has: page.getByRole('rowheader', { name: '25–49' }) });
  await expect(step).toContainText(count(dale.filter((r) => r[5] >= 25 && r[5] < 50).length));

  await note.getByRole('button', { name: 'Show only these farms' }).press('Enter');
  await expect(page.getByTestId('supplier-totals')).toContainText(`${count(dale.length)} farms`);
  await expect(page.getByTestId('kpi-farms')).toContainText(count(dale.length));
  await expect(note).toBeHidden();
  expect(errors).toEqual([]);
});

test('a phone does not download the charts until they are opened', async ({ page }) => {
  const chartRequests: string[] = [];
  page.on('request', (r) => { if (/\/Charts-[^/]*\.js$/.test(r.url())) chartRequests.push(r.url()); });
  await open(page, 390);
  await page.waitForLoadState('networkidle');
  expect(chartRequests).toEqual([]);
  await page.getByTestId('toggle-insights').click();
  await chartsDrawn(page);
  expect(chartRequests).toHaveLength(1);
});

test('charts survive closing and reopening the panel without piling up', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await chartsDrawn(page);
  for (let i = 0; i < 3; i += 1) {
    await page.getByTestId('close-insights').click();
    await page.getByTestId('toggle-insights').click();
  }
  await page.setViewportSize({ width: 1000, height: 900 });
  await chartsDrawn(page);
  await expect(page.getByTestId('panel-insights').locator('[_echarts_instance_]')).toHaveCount(2);
  // The timeline has its own two, and nothing else is left behind.
  await expect(page.locator('.timeline [_echarts_instance_]')).toHaveCount(2);
  await expect(page.locator('[_echarts_instance_]')).toHaveCount(4);
  await expect.poll(async () => {
    const chart = (await page.getByTestId('share-chart').boundingBox())!;
    const canvas = (await page.getByTestId('share-chart').locator('canvas').boundingBox())!;
    return Math.abs(chart.width - canvas.width);
  }).toBeLessThan(2);
  expect(errors).toEqual([]);
});

test('if the chart code cannot be downloaded the map and farm list still work', async ({ page }) => {
  await page.route('**/Charts-*.js', (route) => route.abort());
  await open(page);
  await expect(page.getByRole('alert')).toContainText('The charts stopped working');
  await page.getByRole('button', { name: 'Farm list' }).click();
  await expect(page.getByTestId('panel-insights')).toContainText('Supplying farms');
});

test('charts and highlighting work on a phone', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, 390);
  await page.getByTestId('toggle-insights').click();
  await chartsDrawn(page);
  await page.getByTestId('close-insights').click();
  await page.getByTestId('legend').locator('summary').click();
  await legendName(page, 'Strathroy Dairy').click();
  await page.getByTestId('toggle-insights').click();
  await expect(page.getByTestId('iso-note')).toContainText('Strathroy Dairy');
  await page.getByTestId('iso-note').getByRole('button', { name: 'View map' }).click();
  await expect(page.getByTestId('panel-insights')).toBeHidden();
  expect(errors).toEqual([]);
});
