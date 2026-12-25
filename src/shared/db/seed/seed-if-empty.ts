import type { Temporal } from 'temporal-polyfill';
import type { Database } from '../create-database';
import { doctors, specialties, user } from '../schema';
import { buildSeedData } from './build-seed-data';
import { insertSeedData } from './insert-seed-data';

/**
 * Loads the demo dataset into a new database. Never changes one that already has any users,
 * doctors or specialties. Returns whether it seeded.
 */
export async function seedIfEmpty(database: Database, now: Temporal.Instant): Promise<boolean> {
  return database.transaction(async (transaction) => {
    for (const table of [user, doctors, specialties]) {
      const rows = await transaction.select({ id: table.id }).from(table).limit(1);
      if (rows.length > 0) return false;
    }
    await insertSeedData(transaction, buildSeedData({ now }));
    return true;
  });
}
