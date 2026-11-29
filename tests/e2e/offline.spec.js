// F10 + C5: offline, a known page comes back as itself; anything else gets the receiver with 404.
import { test, expect } from '@playwright/test';

test('offline: known page from cache, unknown path -> receiver 404', async ({ page, context }) => {
  await page.goto('/ghost');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    for (let i = 0; i < 50 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
  });
  await page.waitForFunction(async () => (await (await caches.open('kilo404-v5')).match('/logbook')) !== undefined);
  await context.setOffline(true);

  const known = await page.goto('/logbook');
  expect(known.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Logbook');

  const lost = await page.goto('/zzz-nope');
  expect(lost.status()).toBe(404);
  await expect(page.locator('#offline')).toContainText('Carrier lost');
});
