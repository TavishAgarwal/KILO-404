// F2 + F6: keyboard only.
import { test, expect } from '@playwright/test';

test('Tab order: skip link, best match, Home', async ({ page }) => {
  await page.goto('/operater');
  await expect(page.locator('#best-match')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText('Skip to Home');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('id', 'best-link');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveText('Home');
});

test('P opens the back panel', async ({ page }) => {
  await page.goto('/ghost');
  await page.keyboard.press('p');
  await expect(page.locator('#pad')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apply pad' })).toBeFocused();
});

test('dial is a slider that moves with the arrow keys', async ({ page }) => {
  await page.goto('/ghost');
  const dial = page.getByRole('slider');
  await dial.focus();
  const before = Number(await dial.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowRight');
  await expect(dial).not.toHaveAttribute('aria-valuenow', String(before));
  await expect(dial).toHaveAttribute('aria-valuetext', /megahertz/);
});
