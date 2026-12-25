import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { doctors, user } from '../schema';
import { createTestDatabase, resetTestDatabase } from '../testing/test-database';
import { seedIfEmpty } from './seed-if-empty';

const { database, close } = createTestDatabase({ maxConnections: 1 });
const now = Temporal.Instant.from('2027-01-13T12:00:00Z');

beforeEach(() => resetTestDatabase(database));
afterAll(close);

describe('seedIfEmpty', () => {
  it('loads the demo data into a new database, and only once', async () => {
    expect(await seedIfEmpty(database, now)).toBe(true);
    expect(await database.$count(doctors)).toBe(36);

    expect(await seedIfEmpty(database, now)).toBe(false);
    expect(await database.$count(doctors)).toBe(36);
  });

  it('leaves a database with any user alone', async () => {
    await database.insert(user).values({
      id: 'visitor',
      name: 'Jonas Weber (Demo)',
      email: 'jonas-weber@demo.termio.invalid',
      role: 'patient',
      isDemo: true,
    });
    expect(await seedIfEmpty(database, now)).toBe(false);
    expect(await database.$count(doctors)).toBe(0);
    expect(await database.$count(user)).toBe(1);
  });
});
