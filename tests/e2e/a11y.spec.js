// F9: axe-core scan (WCAG 2.1 A/AA rules) on the 404 page before and after the decode, and the home page.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const serious = (r) => r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.length}`);
const scan = (page) => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

test('404 page, fresh', async ({ page }) => {
  await page.goto('/operater');
  await page.waitForTimeout(1500);
  expect(serious(await scan(page))).toEqual([]);
});

test('404 page, decoded', async ({ page }) => {
  await page.goto('/operater');
  await page.keyboard.press('p');
  await page.getByRole('button', { name: 'Apply pad' }).click();
  await expect(page.locator('#plaintext')).toContainText('K4', { timeout: 10_000 });
  expect(serious(await scan(page))).toEqual([]);
});

test('home page', async ({ page }) => {
  await page.goto('/');
  expect(serious(await scan(page))).toEqual([]);
});
