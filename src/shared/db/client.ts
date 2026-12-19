import 'server-only';
import { getServerEnvironment } from '@/shared/config/server-env';
import { createDatabase, type Database } from './create-database';

const globalForDatabase = globalThis as typeof globalThis & { termioDatabase?: Database };

/**
 * The app's database. Created on first use (so builds without a database still work) and
 * kept on `globalThis` so hot reloads in development don't open a new pool each time.
 */
export function getDatabase(): Database {
  globalForDatabase.termioDatabase ??= createDatabase(getServerEnvironment().DATABASE_URL, {
    maxConnections: process.env.NODE_ENV === 'production' ? 5 : 10,
  }).database;
  return globalForDatabase.termioDatabase;
}
