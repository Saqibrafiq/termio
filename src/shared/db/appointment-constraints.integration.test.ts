import { eq } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { InstantRange } from './instant-range';
import { mapDatabaseError } from './map-database-error';
import { appointments, doctors, specialties, user } from './schema';
import { createTestDatabase, resetTestDatabase } from './testing/test-database';

const { database, close } = createTestDatabase({ maxConnections: 4 });

const DOCTOR_ID = '00000000-0000-4000-8000-000000000001';
const OTHER_DOCTOR_ID = '00000000-0000-4000-8000-000000000002';
const PATIENT_ID = 'patient-jonas';
const OTHER_PATIENT_ID = 'patient-mia';

function slot(start: string, minutes = 20): InstantRange {
  const instant = Temporal.Instant.from(start);
  return { start: instant, end: instant.add({ minutes }) };
}

function book(values: { doctorId?: string; patientId?: string; period: InstantRange }) {
  return database
    .insert(appointments)
    .values({ doctorId: DOCTOR_ID, patientId: PATIENT_ID, ...values })
    .returning();
}

async function errorOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the query to fail');
}

beforeEach(async () => {
  await resetTestDatabase(database);
  const [specialty] = await database
    .insert(specialties)
    .values({ slug: 'general-practice', name: 'General practice' })
    .returning();
  await database.insert(user).values([
    {
      id: PATIENT_ID,
      name: 'Jonas Weber (Demo)',
      email: 'jonas@demo.termio.invalid',
      isDemo: true,
    },
    {
      id: OTHER_PATIENT_ID,
      name: 'Mia Krüger (Demo)',
      email: 'mia@demo.termio.invalid',
      isDemo: true,
    },
  ]);
  const doctorDefaults = {
    specialtyId: specialty!.id,
    bio: 'Fictional doctor.',
    languages: ['de'],
    city: 'Erlangen',
    address: 'Hauptstraße 41, 91054 Erlangen',
    insurance: ['statutory'],
    practicePhone: '09131 0000 01',
  };
  await database.insert(doctors).values([
    {
      ...doctorDefaults,
      id: DOCTOR_ID,
      slug: 'lena-hoffmann',
      displayName: 'Dr. Lena Hoffmann',
      avatarSeed: 'lh',
      practiceName: 'Praxis Hoffmann',
    },
    {
      ...doctorDefaults,
      id: OTHER_DOCTOR_ID,
      slug: 'felix-wagner',
      displayName: 'Dr. Felix Wagner',
      avatarSeed: 'fw',
      practiceName: 'Praxis Wagner',
    },
  ]);
});

afterAll(async () => {
  await close();
});

describe('appointment constraints', () => {
  it('stores and reads a period as the same UTC instants', async () => {
    const period = slot('2027-01-12T09:20:00Z');
    const [created] = await book({ period });
    const [stored] = await database
      .select()
      .from(appointments)
      .where(eq(appointments.id, created!.id));
    expect(stored!.period.start.equals(period.start)).toBe(true);
    expect(stored!.period.end.equals(period.end)).toBe(true);
  });

  it('rejects a booking that overlaps an existing appointment at the same doctor', async () => {
    await book({ period: slot('2027-01-12T09:20:00Z') });
    const error = await errorOf(
      book({ patientId: OTHER_PATIENT_ID, period: slot('2027-01-12T09:30:00Z') }),
    );
    expect(mapDatabaseError(error)).toBe('SLOT_TAKEN');
  });

  it('allows back-to-back appointments because ranges are half-open', async () => {
    await book({ period: slot('2027-01-12T09:20:00Z') });
    await expect(
      book({ patientId: OTHER_PATIENT_ID, period: slot('2027-01-12T09:40:00Z') }),
    ).resolves.toHaveLength(1);
  });

  it('allows the same time at two different doctors for two patients', async () => {
    await book({ period: slot('2027-01-12T09:20:00Z') });
    await expect(
      book({
        doctorId: OTHER_DOCTOR_ID,
        patientId: OTHER_PATIENT_ID,
        period: slot('2027-01-12T09:20:00Z'),
      }),
    ).resolves.toHaveLength(1);
  });

  it('rejects a patient booking two doctors at overlapping times', async () => {
    await book({ period: slot('2027-01-12T09:20:00Z') });
    const error = await errorOf(
      book({ doctorId: OTHER_DOCTOR_ID, period: slot('2027-01-12T09:30:00Z') }),
    );
    expect(mapDatabaseError(error)).toBe('PATIENT_ALREADY_BOOKED');
  });

  it('frees the slot again once the appointment is cancelled', async () => {
    const [first] = await book({ period: slot('2027-01-12T09:20:00Z') });
    await database
      .update(appointments)
      .set({ status: 'cancelled', cancelledBy: 'patient', cancelledAt: new Date() })
      .where(eq(appointments.id, first!.id));
    await expect(
      book({ patientId: OTHER_PATIENT_ID, period: slot('2027-01-12T09:20:00Z') }),
    ).resolves.toHaveLength(1);
  });

  it('rejects a cancelled appointment without who cancelled it', async () => {
    const [first] = await book({ period: slot('2027-01-12T09:20:00Z') });
    await expect(
      database
        .update(appointments)
        .set({ status: 'cancelled' })
        .where(eq(appointments.id, first!.id)),
    ).rejects.toMatchObject({
      cause: { constraint_name: 'appointments_cancellation_consistent' },
    });
  });

  it('rejects a reason longer than 140 characters', async () => {
    await expect(
      database.insert(appointments).values({
        doctorId: DOCTOR_ID,
        patientId: PATIENT_ID,
        period: slot('2027-01-12T09:20:00Z'),
        reason: 'x'.repeat(141),
      }),
    ).rejects.toMatchObject({ cause: { constraint_name: 'appointments_reason_length' } });
  });

  it('lets exactly one of two simultaneous bookings for the same slot win', async () => {
    const period = slot('2027-01-12T10:20:00Z');
    const results = await Promise.allSettled([
      book({ patientId: PATIENT_ID, period }),
      book({ patientId: OTHER_PATIENT_ID, period }),
    ]);
    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(mapDatabaseError((rejected[0] as PromiseRejectedResult).reason)).toBe('SLOT_TAKEN');
  });
});
