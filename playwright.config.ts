import { defineConfig, devices } from '@playwright/test';

const port = 3100;
const baseURL = `http://localhost:${port}`;

// End-to-end tests use the test database, seeded fresh by e2e/global-setup.ts.
export const e2eDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? 'postgres://termio:termio@localhost:5433/termio_test';

/** Test-only secret for /api/cron/* (the reminder job). */
export const e2eCronSecret = 'end-to-end-tests-only-cron-secret-not-real';

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    // Stable tests: animations follow prefers-reduced-motion.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
  // Tests run against the production build, as in CI.
  webServer: {
    command: `pnpm start --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...(process.env as Record<string, string>),
      DATABASE_URL: e2eDatabaseUrl,
      // Test-only value; real secrets live in .env.local and Vercel.
      BETTER_AUTH_SECRET: 'end-to-end-tests-only-not-a-real-secret',
      BETTER_AUTH_URL: baseURL,
      NEXT_PUBLIC_SITE_URL: baseURL,
      CRON_SECRET: e2eCronSecret,
    },
  },
});
