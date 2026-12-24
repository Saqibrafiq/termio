import { eq } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { SessionUser } from '@/shared/auth/session-user';
import {
  appointments,
  availabilityRules,
  doctors,
  specialties,
  timeOffPeriods,
  user,
} from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import { cancelAppointmentAsDoctor } from './cancel-appointment-as-doctor';
import { getDoctorForUser, loadSchedule } from './queries';

const { database, close } = createTestDatabase({ maxConnections: 2 });

const BERLIN = 'Europe/Berlin';
const LENA = '00000000-0000-4000-8000-000000000001';
const PAUL = '00000000-0000-4000-8000-000000000002';
const LAST_MONTH = '00000000-0000-4000-8000-0000000000a1';
const TUESDAY_EARLY = '00000000-0000-4000-8000-0000000000a2';
const TUESDAY_LATE = '00000000-0000-4000-8000-0000000000a3';
const TUESDAY_CANCELLED = '00000000-0000-4000-8000-0000000000a4';
const PAULS_PATIENT = '00000000-0000-4000-8000-0000000000a5';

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
const paul: SessionUser = {
  id: 'doctor-2',
  name: 'Dr. Paul Neumann',
  role: 'doctor',
  isDemo: false,
};

function berlin(dateTime: string) {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(BERLIN).toInstant();
}

function period(start: string, minutes = 20) {
  const startInstant = berlin(start);
  return { start: startInstant, end: startInstant.add({ minutes }) };
}

// Tuesday 12 January 2027, 10:08 in Berlin.
const now = berlin('2027-01-12T10:08');

function doctorValues(
  id: string,
  userId: string,
  slug: string,
  displayName: string,
  specialtyId: string,
) {
  return {
    id,
    userId,
    specialtyId,
    slug,
    displayName,
    bio: 'Fictional doctor.',
    languages: ['de'],
    city: 'Erlangen',
    address: 'Hauptstraße 41, 91054 Erlangen',
    insurance: ['statutory'],
    practicePhone: '09131 555 0142',
    avatarSeed: slug,
    practiceName: `Praxis ${displayName.split(' ').at(-1)}`,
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
    { id: paul.id, name: paul.name, email: 'paul@demo.termio.invalid', role: 'doctor' },
  ]);
  const [specialty] = await database
    .insert(specialties)
    .values({ slug: 'general-practice', name: 'General practice' })
    .returning();
  await database
    .insert(doctors)
    .values([
      doctorValues(LENA, lena.id, 'lena-hoffmann', 'Dr. Lena Hoffmann', specialty!.id),
      doctorValues(PAUL, paul.id, 'paul-neumann', 'Dr. Paul Neumann', specialty!.id),
    ]);
  // Tuesdays 09:00–11:00, 20-minute slots: six a day.
  await database.insert(availabilityRules).values({
    doctorId: LENA,
    weekday: 2,
    startLocal: '09:00',
    endLocal: '11:00',
    validFrom: '2026-01-01',
  });
  await database.insert(appointments).values([
    {
      id: LAST_MONTH,
      doctorId: LENA,
      patientId: jonas.id,
      period: period('2026-12-08T09:00'),
      status: 'completed',
    },
    { id: TUESDAY_EARLY, doctorId: LENA, patientId: mia.id, period: period('2027-01-12T09:20') },
    {
      id: TUESDAY_LATE,
      doctorId: LENA,
      patientId: jonas.id,
      period: period('2027-01-12T10:40'),
      reason: 'Follow-up',
    },
    {
      id: TUESDAY_CANCELLED,
      doctorId: LENA,
      patientId: mia.id,
      period: period('2027-01-12T10:20'),
      status: 'cancelled',
      cancelledBy: 'patient',
    },
    { id: PAULS_PATIENT, doctorId: PAUL, patientId: mia.id, period: period('2027-01-12T10:40') },
  ]);
});

afterAll(async () => {
  await close();
});

async function getAppointment(id: string) {
  const [row] = await database.select().from(appointments).where(eq(appointments.id, id));
  return row!;
}

describe('loadSchedule', () => {
  it('lays out the doctor’s day with states, earlier visits and free times', async () => {
    const doctor = (await getDoctorForUser(lena.id))!;
    const { days, grid } = await loadSchedule({ doctor, dates: ['2027-01-12'], now });
    const [day] = days;

    expect(grid).toEqual({ startMinute: 540, endMinute: 660 });
    expect(day!.entries.map((entry) => [entry.time, entry.patientName, entry.state])).toEqual([
      ['09:20', 'Mia Krüger (Demo)', 'done'],
      ['10:40', 'Jonas Weber (Demo)', 'next'],
    ]);
    expect(day!.entries[1]).toMatchObject({
      reason: 'Follow-up',
      earlierVisits: 1,
      lastVisitAt: '2026-12-08T08:00:00Z',
    });
    expect(day!.cancelledCount).toBe(1);
    expect(day!.capacity).toBe(6);
    // 10:20 was cancelled, so it is free again (10:00 is inside the two-hour lead time).
    expect(day!.freeTimes).toEqual([]);
  });

  it('leaves out the free time a time off covers', async () => {
    await database.insert(timeOffPeriods).values({
      doctorId: LENA,
      period: { start: berlin('2027-01-19T09:00'), end: berlin('2027-01-19T10:00') },
    });
    const doctor = (await getDoctorForUser(lena.id))!;

    const { days } = await loadSchedule({ doctor, dates: ['2027-01-19'], now });

    expect(days[0]!.freeTimes).toEqual(['10:00', '10:20', '10:40']);
    expect(days[0]!.blocks).toContainEqual({ kind: 'time-off', startMinute: 540, endMinute: 600 });
  });

  it('finds no doctor profile for a patient', async () => {
    expect(await getDoctorForUser(jonas.id)).toBeNull();
  });
});

function cancel(input: object, actor: SessionUser | null = lena) {
  return cancelAppointmentAsDoctor({
    input: { appointmentId: TUESDAY_LATE, reason: 'unavailable', ...input },
    user: actor,
    now,
  });
}

describe('cancelAppointmentAsDoctor', () => {
  it('cancels with the doctor’s message and frees the time', async () => {
    const result = await cancel({ message: 'Sorry, please pick a new time online.' });

    expect(result).toEqual({ ok: true, data: { id: TUESDAY_LATE, hasChanged: true } });
    const row = await getAppointment(TUESDAY_LATE);
    expect(row).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'doctor',
      cancelReason: 'Sorry, please pick a new time online.',
      version: 2,
    });
    expect(row.cancelledAt).toEqual(new Date(now.epochMilliseconds));
  });

  it('stores the chosen reason as a sentence when there is no message', async () => {
    await cancel({});

    expect((await getAppointment(TUESDAY_LATE)).cancelReason).toBe(
      'The doctor is unavailable at this time.',
    );
  });

  it('is fine when it was already cancelled', async () => {
    await cancel({});

    expect(await cancel({})).toEqual({ ok: true, data: { id: TUESDAY_LATE, hasChanged: false } });
  });

  it('refuses an appointment that has started', async () => {
    const result = await cancel({ appointmentId: TUESDAY_EARLY });

    expect(result).toMatchObject({ ok: false, code: 'CANCELLATION_WINDOW_CLOSED' });
    expect((await getAppointment(TUESDAY_EARLY)).status).toBe('booked');
  });

  it('only lets a doctor cancel their own appointments', async () => {
    expect(await cancel({ appointmentId: PAULS_PATIENT })).toMatchObject({
      ok: false,
      code: 'NOT_FOUND',
    });
    expect(await cancel({}, paul)).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    expect((await getAppointment(PAULS_PATIENT)).status).toBe('booked');
  });

  it('refuses patients, signed-out visitors and bad input', async () => {
    expect(await cancel({}, jonas)).toMatchObject({ ok: false, code: 'FORBIDDEN' });
    expect(await cancel({}, null)).toMatchObject({ ok: false, code: 'UNAUTHORIZED' });
    expect(await cancel({ reason: 'bored' })).toMatchObject({
      ok: false,
      code: 'VALIDATION',
      fieldErrors: { reason: expect.any(Array) },
    });
  });
});
