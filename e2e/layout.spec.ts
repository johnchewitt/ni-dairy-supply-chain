import { expect, test, type Page } from '@playwright/test';

const panel = (page: Page, name: string) => page.getByTestId(`panel-${name}`);
const toggleButton = (page: Page, name: string) => page.getByTestId(`toggle-${name}`).getByRole('button');

test('narrowing never stacks panels and widening restores them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel(page, 'filters')).toBeHidden();
  await expect(panel(page, 'insights')).toBeHidden();
  await page.getByTestId('toggle-filters').click();
  await page.getByTestId('toggle-insights').click();
  await expect(panel(page, 'filters')).toBeHidden();
  await expect(panel(page, 'insights')).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(panel(page, 'filters')).toBeVisible();
  await expect(panel(page, 'insights')).toBeVisible();
});

test('rail works from the keyboard and reports on/off state', async ({ page }) => {
  await page.goto('/');
  await expect(toggleButton(page, 'filters')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Tab'); // view switcher, supply chain
  await expect(page.getByTestId('view-chain')).toBeFocused();
  await page.keyboard.press('Tab'); // view switcher, TB risk
  await page.keyboard.press('Tab'); // header menu
  await expect(page.getByTestId('overflow-trigger').getByRole('button')).toBeFocused();
  await page.keyboard.press('Tab'); // the Sources button under the header
  await expect(page.getByRole('button', { name: 'Sources' })).toBeFocused();
  await page.keyboard.press('Tab'); // rail, which then uses the arrow keys
  await expect(page.getByTestId('show-map').getByRole('button')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(toggleButton(page, 'filters')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel(page, 'filters')).toBeHidden();
  await expect(toggleButton(page, 'filters')).toHaveAttribute('aria-pressed', 'false');
});

test('closing a panel returns focus to its rail button', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('close-insights').click();
  await expect(toggleButton(page, 'insights')).toBeFocused();
});

test('Escape closes a phone overlay', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByTestId('toggle-filters').click();
  await page.keyboard.press('Escape');
  await expect(panel(page, 'filters')).toBeHidden();
  await expect(toggleButton(page, 'filters')).toBeFocused();
});

test('Map button clears the side panels', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('show-map').click();
  await expect(panel(page, 'filters')).toBeHidden();
  await expect(panel(page, 'insights')).toBeHidden();
});

for (const width of [320, 390]) {
  test(`phone header and menu are complete at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('synthetic-badge')).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('overflow-trigger')).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('nav-data')).toBeInViewport();
    await page.getByTestId('overflow-trigger').click();
    await expect(page.getByText('TB risk view', { exact: true })).toBeVisible();
    await page.getByText('Hide timeline').click();
    await expect(page.locator('.timeline')).toHaveCount(0);
  });
}

test('overflow menu resets the layout from the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('show-map').click();
  await page.getByTestId('overflow-trigger').getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Reset layout')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(panel(page, 'filters')).toBeVisible();
});
