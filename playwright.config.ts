import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4313';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 1,
  timeout: 20_000,
  reporter: 'list',
  use: { baseURL: url, viewport: { width: 1440, height: 900 } },
  projects: [{ name: 'chrome', use: { channel: 'chrome' } }],
  webServer: { command: 'node tests/e2e/serve.mjs 4313', url },
});
