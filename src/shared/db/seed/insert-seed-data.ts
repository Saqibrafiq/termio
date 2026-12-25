import type { Database } from '../create-database';
import * as schema from '../schema';
import type { buildSeedData } from './build-seed-data';

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Inserts the demo dataset into empty tables. */
export async function insertSeedData(
  transaction: Transaction,
  data: ReturnType<typeof buildSeedData>,
): Promise<void> {
  await transaction.insert(schema.specialties).values(data.specialties);
  await transaction.insert(schema.user).values(data.users);
  await transaction.insert(schema.doctors).values(data.doctors);
  await transaction.insert(schema.availabilityRules).values(data.availabilityRules);
  if (data.timeOffPeriods.length > 0) {
    await transaction.insert(schema.timeOffPeriods).values(data.timeOffPeriods);
  }
  await transaction.insert(schema.appointments).values(data.appointments);
}
