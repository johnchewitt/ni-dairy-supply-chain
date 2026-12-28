import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors } from './errors';

const farms = JSON.parse(readFileSync('public/data/farms.json', 'utf8')).rows as string[][];
const drawn = (page: Page) => expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3050');
const chooseDale = (page: Page) => page.getByRole('group', { name: 'Processor' }).getByText('Dale Farm').click();
const ringed = (page: Page) => page.evaluate(() => window.__demoView!.map!.layers.filter((l) => l.title === 'Chosen site').length);

test('a farm popup says its TB rate is a published figure', async ({ page }) => {
  await page.goto('/');
  await drawn(page);
  await page.getByRole('button', { name: 'Farm list' }).click();
  for (const [dvo, words] of [['Newtownards', 'published figure'], ['Omagh', 'published figure']]) {
    const farm = farms.find((r) => r[4] === dvo)!;
    await page.getByRole('button', { name: 'Clear all' }).click({ force: true }).catch(() => undefined);
    const processor = page.getByRole('group', { name: 'Processor' }).locator('calcite-label').nth(Number(farm[7]));
    await processor.click();
    await page.getByRole('searchbox').fill(farm[0]!);
    await page.getByTestId('supplier-rows').getByRole('button').first().click();
    await expect(page.getByText(`${farm[0]} (synthetic)`).first()).toBeVisible();
    await expect(page.locator('dd', { hasText: words }).first()).toBeVisible();
    // Nothing of ours may lie over the popup's last row.
    await expect(page.locator('.basemap-picker')).toBeHidden();
    await processor.click();
    await page.evaluate(() => window.__demoView!.closePopup());
    await expect(page.locator('.basemap-picker')).toBeVisible();
  }
});

test('the sources note opens, separates invented from published, and closes with Escape', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Sources' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Sources and method' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Invented for this demonstrator');
  await expect(dialog).toContainText('Newtownards 14.59%');
  await expect(dialog).toContainText('Crown copyright');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  expect(errors).toEqual([]);
});

test('the home button shows all of Northern Ireland again, and the chosen site is ringed', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await drawn(page);
  const scale = () => page.evaluate(() => window.__demoView!.scale);
  await expect.poll(async () => page.evaluate(() => window.__demoView!.stationary)).toBe(true);
  const start = await scale();
  await page.evaluate(() => window.__demoView!.goTo({ center: [-6.3, 54.6], zoom: 14 }, { animate: false }));
  await page.getByRole('button', { name: 'Show all of Northern Ireland' }).click();
  await expect.poll(scale).toBeCloseTo(start, -5);
  expect(await ringed(page)).toBe(0);
  await chooseDale(page);
  expect(await ringed(page)).toBe(0);
  await page.getByTestId('site-select').evaluate((el) => {
    const select = el.shadowRoot!.querySelector('select')!;
    select.value = 'Omagh';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect.poll(() => ringed(page)).toBe(1);
  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect.poll(() => ringed(page)).toBe(0);
});

test('figures and filters are usable while the map code is still downloading', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/MapContainer-*.js', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/');
  await expect(page.getByTestId('kpi-farms')).toContainText('3,050');
  await expect(page.getByText('Loading the map', { exact: true })).toBeVisible();
  release();
  await drawn(page);
});

test('if the map code cannot be downloaded the rest still works and Retry reloads', async ({ page }) => {
  await page.route('**/MapContainer-*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('The map stopped working');
  await expect(page.getByTestId('kpi-farms')).toContainText('3,050');
  await page.unroute('**/MapContainer-*.js');
  await page.getByRole('button', { name: 'Retry' }).click();
  await drawn(page);
});

for (const [width, height] of [[320, 640], [390, 780], [768, 1024], [844, 390], [1024, 768], [1440, 900]]) {
  test(`map controls do not overlap at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width: width!, height: height! });
    await page.goto('/');
    await drawn(page);
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const clash = (a: Awaited<ReturnType<typeof box>>, b: typeof a) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    const [legend, picker, tools, kpis] = [await box('.legend summary'), await box('.basemap-picker'), await box('.map-tools'), await box('.kpis')];
    expect(clash(legend, picker), 'legend and basemap bar').toBe(false);
    expect(clash(tools, picker), 'map buttons and basemap bar').toBe(false);
    expect(clash(tools, kpis), 'map buttons and figures').toBe(false);
    await expect(page.locator('.map-home')).toBeInViewport({ ratio: 1 });
  });
}
