import { defineConfig, devices } from '@playwright/test';

/**
 * The smoke test against a deployed site (see .github/workflows/deploy.yml):
 * SMOKE_TEST_URL=https://… pnpm test:smoke
 */
const baseURL = process.env.SMOKE_TEST_URL;
if (!baseURL) throw new Error('Set SMOKE_TEST_URL to the address of the deployed site.');

export default defineConfig({
  testDir: './e2e',
  testMatch: 'smoke.spec.ts',
  forbidOnly: true,
  retries: 1,
  // The first visit wakes the functions and the database.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
});
