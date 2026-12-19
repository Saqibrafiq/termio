import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { createDatabase } from '../create-database';
import { getTestDatabaseUrl } from './test-database';

/** Applies all migrations to the test database once before the integration tests. */
export default async function setup(): Promise<void> {
  const url = getTestDatabaseUrl();
  if (!/\/termio_test(\?|$)/.test(url)) {
    throw new Error(`Integration tests only run against a database named termio_test, got ${url}`);
  }
  const { database, close } = createDatabase(url, { maxConnections: 1 });
  try {
    await migrate(database, { migrationsFolder: 'src/shared/db/migrations' });
  } finally {
    await close();
  }
}
