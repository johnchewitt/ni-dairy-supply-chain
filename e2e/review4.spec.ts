import type GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js';
import type Polygon from '@arcgis/core/geometry/Polygon.js';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors } from './errors';

// Checks added by the review of Stage 4. Expected figures come from the data file, not the app.
type Row = [string, number, number, string, string, number, number, number, string, number | null, number, number];
const file = JSON.parse(readFileSync('public/data/farms.json', 'utf8')) as { rows: Row[] };
const { rows } = file;
const total = (set: Row[]) => set.reduce((a, r) => a + r[6], 0);
const pct = (set: Row[]) => `${((total(set) / total(rows)) * 100).toFixed(1)}%`;

async function open(page: Page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3048');
  await page.getByTestId('nav-scenarios').click();
}
const panel = (page: Page) => page.getByTestId('panel-insights');

/** The rings of the drawn flood band, and where its layer sits against the farms. */
const band = (page: Page) =>
  page.evaluate(() => {
    const layers = window.__demoView!.map!.layers.toArray();
    const layer = layers.find((l) => l.title === 'Flood corridor') as GraphicsLayer | undefined;
    const shape = layer?.graphics.toArray().map((g) => g.geometry).find((g): g is Polygon => g?.type === 'polygon');
    if (!layer || !shape) return null;
    return { rings: shape.rings, under: layers.indexOf(layer) < layers.findIndex((l) => l.title === 'Dairy farms (synthetic)') };
  });

// The curved ends are drawn as short straight parts, so up to three farms within metres of the edge may fall either side.
/** Even-odd test of a point against every ring. */
const inside = (rings: number[][][], x: number, y: number) =>
  rings.reduce((odd, ring) => ring.reduce((o, [ax, ay], i) => {
    const [bx, by] = ring[(i + ring.length - 1) % ring.length]!;
    return ay! > y !== by! > y && x < ((bx! - ax!) * (y - ay!)) / (by! - ay!) + ax! ? !o : o;
  }, odd), false);

test('the flood band on the map covers the farms counted as flooded, and goes with the scenario', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await panel(page).getByRole('button', { name: 'Flood', exact: true }).click();
  for (const corridor of [1, 2, 3]) {
    await panel(page).getByRole('combobox').selectOption(String(corridor));
    // The band is added once its code has loaded, and replaces the one before.
    const covers = (rings: number[][][]) => rows.filter((r) => inside(rings, r[2], r[1]) !== (r[11] === corridor)).length;
    await expect.poll(async () => { const b = await band(page); return b ? covers(b.rings) : rows.length; }).toBeLessThanOrEqual(3);
    const drawn = (await band(page))!;
    expect(drawn.under).toBe(true);
  }
  await panel(page).getByRole('button', { name: 'Clear scenario' }).click();
  await expect.poll(() => band(page)).toBeNull();
  expect(errors).toEqual([]);
});

test('every choice can be compared, ranked by milk, before and after choosing one', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  await panel(page).getByRole('button', { name: 'TB area' }).click();
  const areas = [...new Set(rows.map((r) => r[4]))].map((dvo) => ({ dvo, set: rows.filter((r) => r[4] === dvo) }));
  areas.sort((a, b) => total(b.set) - total(a.set));
  const list = page.getByTestId('ranking').getByRole('listitem');
  await expect(list).toHaveCount(areas.length);
  for (const [i, area] of areas.entries()) await expect(list.nth(i)).toContainText(new RegExp(`^${area.dvo}.*${pct(area.set)}`));

  await list.first().getByRole('button').click();
  await expect(page.getByTestId('impact-pct-all')).toHaveText(pct(areas[0]!.set));
  await expect(panel(page).getByRole('combobox')).toBeFocused();
  await expect(list.first()).toBeHidden();
  const daily = total(areas[0]!.set) / 365;
  await expect(page.getByTestId('impact-daily')).toContainText(`About ${Math.round(daily / 1000).toLocaleString('en-GB')},000 litres a day`);
  await expect(panel(page)).toContainText('Vet areas are approximate');
  await expect(page.getByTestId('scenario-announcement')).toContainText(`TB: ${areas[0]!.dvo} vet area`);
  await expect(page.getByTestId('scenario-announcement')).toContainText(`${areas[0]!.set.length.toLocaleString('en-GB')} farms`);
  expect(errors).toEqual([]);
});

test('keyboard focus is not lost when the control in use goes away', async ({ page }) => {
  await open(page);
  await panel(page).getByRole('button', { name: 'Site closed' }).click();
  await panel(page).getByRole('combobox').selectOption('Omagh');
  await panel(page).getByRole('button', { name: 'Clear scenario' }).press('Enter');
  await expect(panel(page).getByRole('button', { name: 'Site closed' })).toBeFocused();

  await panel(page).getByRole('button', { name: 'Site closed' }).click();
  await panel(page).getByRole('combobox').selectOption('Omagh');
  await page.getByTestId('scenario-summary').getByRole('button', { name: 'Clear scenario' }).press('Enter');
  await expect(page.getByTestId('nav-scenarios')).toBeFocused();
});

test('on a phone the risk figure leads the cards, and focus follows the map and back', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, 390, 780);
  await panel(page).getByRole('button', { name: 'Flood', exact: true }).click();
  await panel(page).getByRole('combobox').selectOption('1');
  await page.getByRole('button', { name: 'Show on map' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Details' })).toBeFocused();
  await expect(page.getByTestId('kpi-risk')).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Details' }).press('Enter');
  await expect(panel(page).getByRole('button', { name: 'Scenarios' })).toBeFocused();
  await panel(page).getByRole('button', { name: 'Clear scenario' }).click();
  await expect(page.getByTestId('kpi-risk')).not.toBeInViewport();
  expect(errors).toEqual([]);
});
