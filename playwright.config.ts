import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: process.env.PW_BASE_URL || 'http://localhost:4322', channel: 'chrome', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1440, height: 900 } }, grepInvert: /@mobile/ },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' }, grep: /@mobile/ },
  ],
  // Set PW_BASE_URL to test an already-running server (e.g. wrangler pages dev on :8788).
  webServer: process.env.PW_BASE_URL ? undefined : {
    command: 'node dist/server/entry.mjs',
    port: 4322,
    reuseExistingServer: false,
    env: { LEAD_RATE_MAX: '1000', SNAPSHOT_RATE_MAX: '1000', SNAPSHOT_FIXTURES: 'true', PORT: '4322', HOST: 'localhost' },
  },
});
