import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors } from './errors';

// Expected figures are worked out here from the data files, not with the app's own code.
const json = (name: string) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'));
const prices = (json('milk_series.json') as { price_ppl: number[] }).price_ppl;
const price = prices.at(-1)!;
const yearChange = Number((price - prices.at(-13)!).toFixed(2)); // as shown

test('the calculator turns a herd size into pounds, from the latest price', async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByTestId('calculator-open').press('Enter');
  const dialog = page.getByTestId('dialog-calculator');
  const result = dialog.getByTestId('calculator-result');
  await expect(dialog.getByLabel('Your price now')).toHaveValue(price.toFixed(2));
  await expect(dialog.getByLabel('Litres per cow a year')).toHaveValue('8400');
  await expect(result).toHaveText('Enter your number of cows to see the effect.');

  await dialog.getByLabel('Dairy cows').fill('100');
  await expect(result).toContainText('About £8,400 less a year');
  await expect(result).toContainText('About £700 less in an average month.');
  await dialog.getByText('Rises').click();
  await expect(result).toContainText('About £8,400 more a year');

  // One tap for last year's change, in whichever direction it went.
  await dialog.getByRole('button', { name: /Same as the last year/ }).press('Enter');
  const pounds = Math.round((100 * 8400 * Math.abs(yearChange)) / 100 / 100) * 100;
  await expect(result).toContainText(`£${pounds.toLocaleString('en-GB')} ${yearChange < 0 ? 'less' : 'more'} a year`);
  await expect(dialog.getByLabel('By, pence a litre')).toHaveValue(Math.abs(yearChange).toFixed(2));

  await dialog.getByLabel('By, pence a litre').fill('a lot');
  await expect(dialog.getByLabel('By, pence a litre')).toHaveAttribute('aria-invalid', 'true');
  await expect(result).toHaveText('Check the figures above.');
  await dialog.getByLabel('By, pence a litre').fill('2');

  // What was typed is still there on reopening, and focus goes back to the link.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('calculator-open')).toBeFocused();
  await page.getByTestId('calculator-open').click();
  await expect(dialog.getByLabel('Dairy cows')).toHaveValue('100');
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  expect(errors).toEqual([]);
});

test('the calculator works on a phone, and without the price file', async ({ page }) => {
  await page.route('**/data/milk_series.json', (route) => route.fulfill({ status: 500, body: '' }));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await page.getByTestId('calculator-open').click();
  const dialog = page.getByTestId('dialog-calculator');
  await expect(dialog.getByRole('alert')).toContainText('type your own');
  await dialog.getByLabel('Dairy cows').fill('1,000');
  await dialog.getByLabel('Your price now').fill('35');
  await expect(dialog.getByTestId('calculator-result')).toContainText('About £84,000 less a year');
  expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
});
