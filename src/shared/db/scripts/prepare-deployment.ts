import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { Temporal } from 'temporal-polyfill';
import { createDatabase } from '../create-database';
import { seedIfEmpty } from '../seed/seed-if-empty';
import { loadDatabaseUrl } from './load-database-url';

/**
 * Runs before `next build` on Vercel: applies migrations and loads the demo data into a new
 * database. The build needs both, because it prerenders the doctor profiles. Migrations need a
 * direct connection, which Neon offers next to the pooled DATABASE_URL.
 */
const url = process.env.DATABASE_URL_UNPOOLED || loadDatabaseUrl();
const { database, close } = createDatabase(url, { maxConnections: 1 });
try {
  await migrate(database, { migrationsFolder: 'src/shared/db/migrations' });
  process.stdout.write('Migrations applied.\n');
  const isSeeded = await seedIfEmpty(database, Temporal.Now.instant());
  process.stdout.write(isSeeded ? 'New database: demo data loaded.\n' : 'Existing data kept.\n');
} finally {
  await close();
}
