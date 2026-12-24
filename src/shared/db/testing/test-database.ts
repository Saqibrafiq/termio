import { sql } from 'drizzle-orm';
import { createDatabase, type Database } from '../create-database';
import { loadEnvironmentFiles } from '../scripts/load-database-url';

const DEFAULT_TEST_DATABASE_URL = 'postgres://termio:termio@localhost:5433/termio_test';

export function getTestDatabaseUrl(): string {
  loadEnvironmentFiles();
  return process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL;
}

export function createTestDatabase(options?: { maxConnections?: number }) {
  return createDatabase(getTestDatabaseUrl(), options);
}

/** Empties every table, so each test starts from a known state. */
export async function resetTestDatabase(database: Database): Promise<void> {
  await database.execute(
    sql`TRUNCATE rate_limits, outbox_emails, appointments, time_off_periods, availability_rules, doctors, specialties, "user", session, account, verification CASCADE`,
  );
}
