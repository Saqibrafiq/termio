import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { createDatabase } from '../create-database';
import { loadDatabaseUrl } from './load-database-url';

const { database, close } = createDatabase(loadDatabaseUrl(), { maxConnections: 1 });
try {
  await migrate(database, { migrationsFolder: 'src/shared/db/migrations' });
  process.stdout.write('Migrations applied.\n');
} finally {
  await close();
}
