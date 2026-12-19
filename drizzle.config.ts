import { defineConfig } from 'drizzle-kit';
import { loadDatabaseUrl } from './src/shared/db/scripts/load-database-url';

export default defineConfig({
  schema: './src/shared/db/schema.ts',
  out: './src/shared/db/migrations',
  dialect: 'postgresql',
  casing: 'snake_case',
  dbCredentials: { url: loadDatabaseUrl() },
  strict: true,
  verbose: true,
});
