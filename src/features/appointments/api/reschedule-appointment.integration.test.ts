import { eq } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { SessionUser } from '@/shared/auth/session-user';
import { appointments, availabilityRules, doctors, specialties, user } from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import { rescheduleAppointment } from './reschedule-appointment';

const { database, close } = createTestDatabase({ maxConnections: 2 });

const BERLIN = 'Europe/Berlin';
const LENA = '00000000-0000-4000-8000-000000000001';
const FELIX = '00000000-0000-4000-8000-000000000002';
const THURSDAY = '00000000-0000-4000-8000-0000000000a1';
const TOMORROW = '00000000-0000-4000-8000-0000000000a2';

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
const lena: SessionUser = {
  id: 'doctor-1',
  name: 'Dr. Lena Hoffmann',
  role: 'doctor',
  isDemo: true,
};

function berlin(dateTime: string) {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(BERLIN).toInstant();
}

function period(start: string) {
  const startInstant = berlin(start);
  return { start: startInstant, end: startInstant.add({ minutes: 20 }) };
}

// Monday 11 January 2027, 12:00 in Berlin.
const now = berlin('2027-01-11T12:00');

function move(slot: string, overrides: Record<string, unknown> = {}) {
  return {
    appointmentId: THURSDAY,
    slotStart: berlin(slot).toString(),
    version: 1,
    ...overrides,
  };
}

beforeEach(async () => {
  await resetTestDatabase(database);
  await database.insert(user).values([
    { id: jonas.id, name: jonas.name, email: 'jonas@demo.termio.invalid', isDemo: true },
    { id: mia.id, name: mia.name, email: 'mia@demo.termio.invalid', isDemo: true },
    {
      id: lena.id,
      name: lena.name,
      email: 'lena@demo.termio.invalid',
      role: 'doctor',
      isDemo: true,
    },
  ]);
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
    practicePhone: '09131 555 0142',
  };
  await database.insert(doctors).values([
    {
      ...base,
      id: LENA,
      userId: lena.id,
      slug: 'lena-hoffmann',
      displayName: 'Dr. Lena Hoffmann',
      avatarSeed: 'lh',
      practiceName: 'Praxis Hoffmann',
    },
    {
      ...base,
      id: FELIX,
      slug: 'felix-wagner',
      displayName: 'Dr. Felix Wagner',
      avatarSeed: 'fw',
      practiceName: 'Praxis Wagner',
    },
  ]);
  // Both work weekdays 08:00–10:00 in 20-minute slots.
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
  await database.insert(appointments).values([
    { id: THURSDAY, doctorId: LENA, patientId: jonas.id, period: period('2027-01-14T09:40') },
    { id: TOMORROW, doctorId: LENA, patientId: jonas.id, period: period('2027-01-12T09:20') },
  ]);
});

afterAll(async () => {
  await close();
});

async function getAppointment(id: string) {
  const [row] = await database.select().from(appointments).where(eq(appointments.id, id));
  return row!;
}

describe('rescheduleAppointment', () => {
  it('moves the appointment to a free time and frees the old one', async () => {
    await database
      .update(appointments)
      .set({ reminderSentAt: new Date('2027-01-13T09:00:00Z') })
      .where(eq(appointments.id, THURSDAY));
    const result = await rescheduleAppointment({
      input: move('2027-01-15T09:00'),
      user: jonas,
      now,
    });

    expect(result).toEqual({
      ok: true,
      data: {
        id: THURSDAY,
        start: '2027-01-15T08:00:00Z',
        end: '2027-01-15T08:20:00Z',
        version: 2,
        previousStart: '2027-01-14T08:40:00Z',
      },
    });
    const row = await getAppointment(THURSDAY);
    expect(row.period.start.toString()).toBe('2027-01-15T08:00:00Z');
    expect(row.version).toBe(2);
    expect(row.reminderSentAt).toBeNull();
    await expect(
      database
        .insert(appointments)
        .values({ doctorId: LENA, patientId: mia.id, period: period('2027-01-14T09:40') }),
    ).resolves.toBeDefined();
  });

  it('moves it back with the new version (Undo)', async () => {
    await rescheduleAppointment({ input: move('2027-01-15T09:00'), user: jonas, now });
    const undo = await rescheduleAppointment({
      input: move('2027-01-14T09:40', { version: 2 }),
      user: jonas,
      now,
    });

    expect(undo).toMatchObject({ ok: true, data: { start: '2027-01-14T08:40:00Z', version: 3 } });
  });

  it('offers the next free times when the new time is taken', async () => {
    await database
      .insert(appointments)
      .values({ doctorId: LENA, patientId: mia.id, period: period('2027-01-15T09:00') });

    const result = await rescheduleAppointment({
      input: move('2027-01-15T09:00'),
      user: jonas,
      now,
    });

    expect(result).toMatchObject({
      ok: false,
      code: 'SLOT_TAKEN',
      alternatives: [
        { start: berlin('2027-01-15T09:20').toString() },
        { start: berlin('2027-01-15T09:40').toString() },
        { start: berlin('2027-01-18T08:00').toString() },
      ],
    });
    expect((await getAppointment(THURSDAY)).version).toBe(1);
  });

  it('rejects a time the doctor does not offer', async () => {
    const result = await rescheduleAppointment({
      input: move('2027-01-15T15:00'),
      user: jonas,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'VALIDATION' });
  });

  it('reports a change made meanwhile', async () => {
    const stale = await rescheduleAppointment({
      input: move('2027-01-15T09:00', { version: 7 }),
      user: jonas,
      now,
    });
    expect(stale).toMatchObject({ ok: false, code: 'APPOINTMENT_CHANGED' });

    await database
      .update(appointments)
      .set({ status: 'cancelled', cancelledBy: 'doctor' })
      .where(eq(appointments.id, THURSDAY));
    const cancelled = await rescheduleAppointment({
      input: move('2027-01-15T09:00'),
      user: jonas,
      now,
    });
    expect(cancelled).toMatchObject({ ok: false, code: 'APPOINTMENT_CHANGED' });
  });

  it('locks changes within 24 hours of the current start', async () => {
    const result = await rescheduleAppointment({
      input: move('2027-01-15T09:00', { appointmentId: TOMORROW }),
      user: jonas,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'CANCELLATION_WINDOW_CLOSED' });
    expect((await getAppointment(TOMORROW)).period.start.toString()).toBe('2027-01-12T08:20:00Z');
  });

  it('refuses a time when the patient is already booked elsewhere', async () => {
    await database
      .insert(appointments)
      .values({ doctorId: FELIX, patientId: jonas.id, period: period('2027-01-15T09:00') });

    const result = await rescheduleAppointment({
      input: move('2027-01-15T09:00'),
      user: jonas,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'PATIENT_ALREADY_BOOKED' });
  });

  it('does not reveal or touch another patient’s appointment', async () => {
    const result = await rescheduleAppointment({
      input: move('2027-01-15T09:00'),
      user: mia,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    expect((await getAppointment(THURSDAY)).version).toBe(1);
  });

  it('rejects signed-out visitors, doctors and malformed input', async () => {
    const input = move('2027-01-15T09:00');

    expect(await rescheduleAppointment({ input, user: null, now })).toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(await rescheduleAppointment({ input, user: lena, now })).toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(
      await rescheduleAppointment({
        input: { ...input, slotStart: 'tomorrow' },
        user: jonas,
        now,
      }),
    ).toMatchObject({ code: 'VALIDATION' });
  });
});
