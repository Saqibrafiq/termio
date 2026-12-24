import { eq } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { SessionUser } from '@/shared/auth/session-user';
import { appointments, availabilityRules, doctors, specialties, user } from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import { bookAppointment } from './book-appointment';

const { database, close } = createTestDatabase({ maxConnections: 4 });

const BERLIN = 'Europe/Berlin';
const LENA = '00000000-0000-4000-8000-000000000001';
const FELIX = '00000000-0000-4000-8000-000000000002';

const jonas: SessionUser = {
  id: 'patient-1',
  name: 'Jonas Weber (Demo)',
  role: 'patient',
  isDemo: true,
};
const mia: SessionUser = {
  id: 'patient-2',
  name: 'Mia Krüger (Demo)',
  role: 'patient',
  isDemo: true,
};
const doctorUser: SessionUser = {
  id: 'doctor-1',
  name: 'Dr. Lena Hoffmann',
  role: 'doctor',
  isDemo: true,
};

function berlin(dateTime: string) {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(BERLIN).toInstant();
}

// Monday 11 January 2027, 07:00 in Berlin.
const now = berlin('2027-01-11T07:00');

function form(overrides: Record<string, string | undefined> = {}) {
  return {
    doctorSlug: 'lena-hoffmann',
    slotStart: berlin('2027-01-12T08:20').toString(),
    reason: 'Annual check-up',
    acceptsCancellationPolicy: 'on',
    ...overrides,
  };
}

beforeEach(async () => {
  await resetTestDatabase(database);
  const [specialty] = await database
    .insert(specialties)
    .values({ slug: 'general-practice', name: 'General practice' })
    .returning();
  const base = {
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
      ...base,
      id: LENA,
      slug: 'lena-hoffmann',
      displayName: 'Dr. Lena Hoffmann',
      avatarSeed: 'lh',
      practiceName: 'Praxis Hoffmann',
      slotMinutes: 20,
    },
    {
      ...base,
      id: FELIX,
      slug: 'felix-wagner',
      displayName: 'Dr. Felix Wagner',
      avatarSeed: 'fw',
      practiceName: 'Praxis Wagner',
      slotMinutes: 30,
    },
  ]);
  // Both work weekdays 08:00–10:00.
  await database.insert(availabilityRules).values(
    [LENA, FELIX].flatMap((doctorId) =>
      [1, 2, 3, 4, 5].map((weekday) => ({
        doctorId,
        weekday,
        startLocal: '08:00',
        endLocal: '10:00',
        validFrom: '2026-01-01',
      })),
    ),
  );
  await database.insert(user).values([
    { id: jonas.id, name: jonas.name, email: 'jonas@demo.termio.invalid', isDemo: true },
    { id: mia.id, name: mia.name, email: 'mia@demo.termio.invalid', isDemo: true },
  ]);
});

afterAll(async () => {
  await close();
});

describe('bookAppointment', () => {
  it('books a free time for a patient', async () => {
    const result = await bookAppointment({ input: form(), user: jonas, now });

    expect(result).toEqual({
      ok: true,
      data: {
        id: expect.any(String),
        doctorId: LENA,
        start: '2027-01-12T07:20:00Z',
        end: '2027-01-12T07:40:00Z',
      },
    });
    const [stored] = await database.select().from(appointments);
    expect(stored).toMatchObject({
      patientId: jonas.id,
      doctorId: LENA,
      status: 'booked',
      reason: 'Annual check-up',
    });
  });

  it('stores an empty reason as null', async () => {
    await bookAppointment({ input: form({ reason: '' }), user: jonas, now });
    const [stored] = await database.select().from(appointments);
    expect(stored?.reason).toBeNull();
  });

  it('rejects signed-out visitors and doctors before touching the database', async () => {
    expect(await bookAppointment({ input: form(), user: null, now })).toMatchObject({
      ok: false,
      code: 'UNAUTHORIZED',
    });
    expect(await bookAppointment({ input: form(), user: doctorUser, now })).toMatchObject({
      ok: false,
      code: 'FORBIDDEN',
    });
    expect(await database.select().from(appointments)).toHaveLength(0);
  });

  it('returns field errors for an invalid form', async () => {
    const result = await bookAppointment({
      input: form({ reason: 'a'.repeat(141), acceptsCancellationPolicy: undefined }),
      user: jonas,
      now,
    });
    expect(result).toMatchObject({
      ok: false,
      code: 'VALIDATION',
      fieldErrors: {
        reason: ['Please shorten this to 140 characters.'],
        acceptsCancellationPolicy: ['Please confirm to continue.'],
      },
    });
  });

  it('returns NOT_FOUND for an unknown doctor', async () => {
    const result = await bookAppointment({
      input: form({ doctorSlug: 'nobody' }),
      user: jonas,
      now,
    });
    expect(result).toMatchObject({ ok: false, code: 'NOT_FOUND' });
  });

  it.each([
    ['not on the 20-minute grid', '2027-01-12T08:10'],
    ['outside opening hours', '2027-01-12T12:00'],
    ['within the 2-hour lead time', '2027-01-11T08:20'],
    ['past the 60-day horizon', '2027-03-15T08:20'],
  ])('rejects a time %s', async (_case, time) => {
    const result = await bookAppointment({
      input: form({ slotStart: berlin(time).toString() }),
      user: jonas,
      now,
    });
    expect(result).toMatchObject({
      ok: false,
      code: 'VALIDATION',
      fieldErrors: { slotStart: [expect.any(String)] },
    });
  });

  it('returns SLOT_TAKEN with the next three free times when the time is booked', async () => {
    await database.insert(appointments).values([
      {
        doctorId: LENA,
        patientId: mia.id,
        period: { start: berlin('2027-01-12T08:20'), end: berlin('2027-01-12T08:40') },
      },
      {
        doctorId: LENA,
        patientId: mia.id,
        period: { start: berlin('2027-01-12T08:40'), end: berlin('2027-01-12T09:00') },
      },
    ]);

    const result = await bookAppointment({ input: form(), user: jonas, now });

    expect(result).toEqual({
      ok: false,
      code: 'SLOT_TAKEN',
      message: 'That time was just booked by someone else.',
      alternatives: [
        { start: '2027-01-12T08:00:00Z', end: '2027-01-12T08:20:00Z' },
        { start: '2027-01-12T08:20:00Z', end: '2027-01-12T08:40:00Z' },
        { start: '2027-01-12T08:40:00Z', end: '2027-01-12T09:00:00Z' },
      ],
    });
  });

  it('lets exactly one of two patients book the same time at once', async () => {
    const results = await Promise.all([
      bookAppointment({ input: form(), user: jonas, now }),
      bookAppointment({ input: form(), user: mia, now }),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    const failure = results.find((result) => !result.ok);
    expect(failure).toMatchObject({ code: 'SLOT_TAKEN', alternatives: expect.any(Array) });
    expect(failure && 'alternatives' in failure && failure.alternatives).toHaveLength(3);
    expect(await database.select().from(appointments)).toHaveLength(1);
  });

  it('returns PATIENT_ALREADY_BOOKED when the patient is busy with another doctor', async () => {
    await bookAppointment({ input: form(), user: jonas, now });

    const result = await bookAppointment({
      input: form({ doctorSlug: 'felix-wagner', slotStart: berlin('2027-01-12T08:00').toString() }),
      user: jonas,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'PATIENT_ALREADY_BOOKED' });
  });

  it('stops a patient at three upcoming appointments, not counting past or cancelled ones', async () => {
    const period = (dateTime: string) => ({
      start: berlin(dateTime),
      end: berlin(dateTime).add({ minutes: 20 }),
    });
    await database.insert(appointments).values([
      { doctorId: LENA, patientId: jonas.id, period: period('2027-01-04T08:00') },
      {
        doctorId: LENA,
        patientId: jonas.id,
        period: period('2027-01-13T08:00'),
        status: 'cancelled',
        cancelledBy: 'patient',
      },
      { doctorId: LENA, patientId: jonas.id, period: period('2027-01-14T08:00') },
      { doctorId: LENA, patientId: jonas.id, period: period('2027-01-15T08:00') },
    ]);

    const third = await bookAppointment({ input: form(), user: jonas, now });
    expect(third.ok).toBe(true);

    const fourth = await bookAppointment({
      input: form({ slotStart: berlin('2027-01-18T08:00').toString() }),
      user: jonas,
      now,
    });
    expect(fourth).toEqual({
      ok: false,
      code: 'APPOINTMENT_LIMIT_REACHED',
      message: 'You already have 3 upcoming appointments. Cancel one to book another.',
    });
    expect(
      await database.select().from(appointments).where(eq(appointments.patientId, jonas.id)),
    ).toHaveLength(5);
  });

  it('returns RATE_LIMITED after ten attempts in ten minutes, and counts per patient', async () => {
    const unknownDoctor = form({ doctorSlug: 'no-such-doctor' });
    for (let attempt = 0; attempt < 10; attempt += 1) {
      expect(await bookAppointment({ input: unknownDoctor, user: jonas, now })).toMatchObject({
        code: 'NOT_FOUND',
      });
    }
    expect(await bookAppointment({ input: form(), user: jonas, now })).toMatchObject({
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Too many attempts. Please wait 10 minutes and try again.',
    });
    expect(await bookAppointment({ input: form(), user: mia, now })).toMatchObject({ ok: true });
    // The next window starts fresh.
    const later = now.add({ minutes: 10 });
    expect(await bookAppointment({ input: unknownDoctor, user: jonas, now: later })).toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
