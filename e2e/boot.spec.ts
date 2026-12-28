import { expect, test } from '@playwright/test';
import { collectErrors } from './errors';

for (const width of [1440, 1024, 390]) {
  test(`boots cleanly at ${width}px`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expect(page.getByTestId('synthetic-badge')).toBeVisible();
    await expect(page.getByTestId('caveat')).toContainText('mocked up');
    await expect(page.getByTestId('map-region')).toBeVisible();
    await expect(page.locator('arcgis-map')).toHaveAttribute('data-farm-count', '3048');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('side panels close and reopen', async ({ page }) => {
  await page.goto('/');
  for (const name of ['filters', 'insights']) {
    const panel = page.getByTestId(`panel-${name}`);
    await expect(panel).toBeVisible();
    await page.getByTestId(`close-${name}`).click();
    await expect(panel).toBeHidden();
    await page.getByTestId(`toggle-${name}`).click();
    await expect(panel).toBeVisible();
  }
});
