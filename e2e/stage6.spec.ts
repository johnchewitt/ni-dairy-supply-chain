import { expect, test, type Page } from '@playwright/test';
import { collectErrors } from './errors';

async function open(page: Page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3048');
}

const zoom = (page: Page) => page.evaluate(() => window.__demoView!.zoom);

test('the map has a name, and a focus ring for keyboard users only', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page);
  const map = page.locator('arcgis-map');
  await expect(page.getByRole('application', { name: /Map of dairy farms \(synthetic\)/ })).toBeVisible();

  await page.getByRole('application').click({ position: { x: 700, y: 420 } });
  await expect(map).not.toHaveAttribute('data-keyfocus');

  await page.getByRole('button', { name: 'Sources' }).focus();
  await page.keyboard.press('Tab'); // the rail
  await page.keyboard.press('Tab'); // the map
  await expect(map).toHaveAttribute('data-keyfocus', '');
  expect(errors).toEqual([]);
});

test('nothing jumps while the page loads', async ({ page }) => {
  await page.addInitScript(() => {
    const win = window as unknown as { shifted: number };
    win.shifted = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) win.shifted += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await open(page, 1280, 720);
  await expect(page.getByTestId('timeline-latest')).toBeVisible();
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => (window as unknown as { shifted?: number }).shifted ?? 0)).toBeLessThan(0.05);
});

test('on a phone, an open panel takes the focus and the map behind it cannot be reached', async ({ page }) => {
  await open(page, 390, 844);
  await page.getByTestId('toggle-filters').click();
  await expect(page.getByTestId('close-filters')).toBeFocused();
  await expect(page.locator('.map-region')).toHaveAttribute('inert');
  await page.keyboard.press('Escape');
  await expect(page.locator('.map-region')).not.toHaveAttribute('inert');
});

test('"Show on map" zooms to the affected farms', async ({ page }) => {
  await open(page, 390, 844);
  const before = await zoom(page);
  await page.getByTestId('nav-scenarios').click();
  const panel = page.getByTestId('panel-insights');
  await panel.getByRole('button', { name: 'Flood' }).click();
  await panel.getByRole('combobox').selectOption({ index: 1 });
  await panel.getByRole('button', { name: 'Show on map' }).click();
  await expect.poll(() => zoom(page)).toBeGreaterThan(before);
  await expect(page.getByRole('button', { name: 'Details' })).toBeFocused();
});

test('a phone held sideways can use part zoom levels', async ({ page }) => {
  await open(page, 780, 390);
  expect(await page.evaluate(() => window.__demoView!.constraints.snapToZoom)).toBe(false);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => page.evaluate(() => window.__demoView!.constraints.snapToZoom)).toBe(true);
});
