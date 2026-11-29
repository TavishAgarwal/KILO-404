// Gates 1-2 in a real browser: the document status, not just curl.
import { test, expect } from '@playwright/test';

for (const [path, status] of [['/', 200], ['/logbook', 200], ['/ghost', 404], ['/deep/lost/page', 404], ['/x?token=abc', 404], ['/api/nope', 404]]) {
  test(`${path} -> ${status}`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res.status()).toBe(status);
  });
}

test('404 page: banner first, best match, Home, security headers, no console errors', async ({ page }) => {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) errors.push(m.text()); });
  const res = await page.goto('/operater');
  expect(res.headers()['content-security-policy']).toContain("default-src 'self'");
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page doesn't exist.");
  await expect(page.locator('#best-link')).toHaveAttribute('href', '/operator');
  await expect(page.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('href', '/');
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('360px: no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/deep/lost/page');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
