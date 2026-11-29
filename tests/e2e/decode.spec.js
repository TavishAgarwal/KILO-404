// F5 + C4: the decode, by the lamp (one click) and by the screws (the curious path).
import { test, expect } from '@playwright/test';

test('lamp lights within 10 s and decodes in one click', async ({ page }) => {
  await page.goto('/operater');
  const lamp = page.getByRole('button', { name: /Incoming transmission/ });
  await expect(lamp).toBeVisible({ timeout: 10_000 });
  await lamp.click();
  await expect(page.locator('#plaintext')).toContainText('NEAREST SIGNAL /OPERATOR', { timeout: 10_000 });
  await expect(page.locator('#follow-link')).toHaveAttribute('href', '/operator');
  await expect(lamp).toBeHidden();
});

test('screws -> pad -> Apply pad', async ({ page }) => {
  await page.goto('/blog/2024/helo');
  for (let n = 1; n <= 4; n++) await page.locator(`.screw[data-n="${n}"]`).click();
  await page.getByRole('button', { name: 'Apply pad' }).click();
  await expect(page.locator('#plaintext')).toContainText('/BLOG/2024/HELLO', { timeout: 10_000 });
});

test('reduced motion: lamp is lit right after the broadcast', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/operater');
  await expect(page.getByRole('button', { name: /Incoming transmission/ })).toBeVisible({ timeout: 1_500 });
  await ctx.close();
});

test('lamp stays dark while the broadcast is still typing', async ({ page }) => {
  await page.goto('/operater');
  await page.waitForTimeout(800);
  await expect(page.getByRole('button', { name: /Incoming transmission/ })).toBeHidden();
});
