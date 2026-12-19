import { sql } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { createDatabase } from '../create-database';
import * as schema from '../schema';
import { buildSeedData } from '../seed/build-seed-data';
import { isLocalDatabase, loadDatabaseUrl } from './load-database-url';

/**
 * Replaces all data with the deterministic demo dataset. Refuses to touch a database that
 * is not on this machine unless `--allow-remote` is passed (used by the demo reset later).
 */
const url = loadDatabaseUrl();
if (!isLocalDatabase(url) && !process.argv.includes('--allow-remote')) {
  console.error('Refusing to reset a remote database. Pass --allow-remote if you mean it.');
  process.exit(1);
}

const data = buildSeedData({ now: Temporal.Now.instant() });
const { database, close } = createDatabase(url, { maxConnections: 1 });

try {
  await database.transaction(async (transaction) => {
    await transaction.execute(
      sql`TRUNCATE outbox_emails, appointments, time_off_periods, availability_rules, doctors, specialties, "user", session, account, verification CASCADE`,
    );
    await transaction.insert(schema.specialties).values(data.specialties);
    await transaction.insert(schema.user).values(data.users);
    await transaction.insert(schema.doctors).values(data.doctors);
    await transaction.insert(schema.availabilityRules).values(data.availabilityRules);
    if (data.timeOffPeriods.length > 0) {
      await transaction.insert(schema.timeOffPeriods).values(data.timeOffPeriods);
    }
    await transaction.insert(schema.appointments).values(data.appointments);
  });
  process.stdout.write(
    `Seeded ${data.specialties.length} specialties, ${data.doctors.length} doctors, ` +
      `${data.availabilityRules.length} weekly rules, ${data.timeOffPeriods.length} time-off periods, ` +
      `${data.appointments.length} appointments.\n`,
  );
} finally {
  await close();
}
