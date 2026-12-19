import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/** Integration tests run against a real Postgres (`termio_test`); see `pnpm test:int`. */
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.integration.test.ts'],
    environment: 'node',
    globalSetup: ['src/shared/db/testing/global-setup.ts'],
    // Test files share one database, so they run one at a time.
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
  },
});
