import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export type DatabaseOptions = {
  /** Connections in the pool. Serverless functions should keep this small. */
  maxConnections?: number;
};

/**
 * Creates a Drizzle database on a postgres.js pool. The session time zone is UTC so
 * `tstzrange` and `timestamptz` values are always printed with a `+00` offset.
 * Used directly by scripts and integration tests; the app uses `client.ts`.
 */
export function createDatabase(url: string, { maxConnections = 10 }: DatabaseOptions = {}) {
  const sql = postgres(url, {
    max: maxConnections,
    connection: { TimeZone: 'UTC' },
    onnotice: () => {},
  });
  const database = drizzle({ client: sql, schema, casing: 'snake_case' });
  return { database, close: () => sql.end({ timeout: 5 }) };
}

export type Database = ReturnType<typeof createDatabase>['database'];
