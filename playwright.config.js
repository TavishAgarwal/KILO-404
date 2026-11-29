// End-to-end + accessibility checks against the local stand-in for Cloudflare (scripts/serve.mjs),
// which returns the same statuses and headers as production. Run: npm run e2e
// Uses the installed Google Chrome by default; without it: npx playwright install chromium && PW_CHANNEL=chromium npm run e2e
import { defineConfig } from '@playwright/test';

const PORT = 8790;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, channel: process.env.PW_CHANNEL ?? 'chrome' },
  webServer: { command: `PORT=${PORT} node scripts/serve.mjs`, url: `http://localhost:${PORT}/`, reuseExistingServer: false },
});
