import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? 'postgres://termio:termio@localhost:5433/termio_test';

/** Integration tests run against a real Postgres (`termio_test`); see `pnpm test:int`. */
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // `server-only` throws outside React Server Components; tests are trusted server code.
      'server-only': fileURLToPath(new URL('./node_modules/server-only/empty.js', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.integration.test.ts'],
    environment: 'node',
    env: {
      // The app's database and auth read these; point them at the test database.
      DATABASE_URL: testDatabaseUrl,
      BETTER_AUTH_SECRET: 'integration-tests-only-not-a-real-secret',
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    },
    globalSetup: ['src/shared/db/testing/global-setup.ts'],
    // Test files share one database, so they run one at a time.
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
  },
});
