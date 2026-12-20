import { eq } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { SessionUser } from '@/shared/auth/session-user';
import { appointments, doctors, specialties, user } from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import { cancelAppointment } from './cancel-appointment';
import { listPatientAppointments } from './queries';

const { database, close } = createTestDatabase({ maxConnections: 2 });

const BERLIN = 'Europe/Berlin';
const LENA = '00000000-0000-4000-8000-000000000001';
const TOMORROW_MORNING = '00000000-0000-4000-8000-0000000000a1';
const THURSDAY = '00000000-0000-4000-8000-0000000000a2';
const LAST_WEEK = '00000000-0000-4000-8000-0000000000a3';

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

function period(start: string, minutes = 20) {
  const startInstant = berlin(start);
  return { start: startInstant, end: startInstant.add({ minutes }) };
}

// Monday 11 January 2027, 12:00 in Berlin.
const now = berlin('2027-01-11T12:00');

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
  await database.insert(doctors).values({
    id: LENA,
    userId: lena.id,
    specialtyId: specialty!.id,
    slug: 'lena-hoffmann',
    displayName: 'Dr. Lena Hoffmann',
    bio: 'Fictional doctor.',
    languages: ['de'],
    city: 'Erlangen',
    address: 'Hauptstraße 41, 91054 Erlangen',
    insurance: ['statutory'],
    practicePhone: '09131 555 0142',
    avatarSeed: 'lh',
    practiceName: 'Praxis Hoffmann',
  });
  await database.insert(appointments).values([
    {
      id: TOMORROW_MORNING,
      doctorId: LENA,
      patientId: jonas.id,
      period: period('2027-01-12T10:20'),
    },
    { id: THURSDAY, doctorId: LENA, patientId: jonas.id, period: period('2027-01-14T09:40') },
    { id: LAST_WEEK, doctorId: LENA, patientId: jonas.id, period: period('2027-01-04T09:00') },
  ]);
});

afterAll(async () => {
  await close();
});

async function getAppointment(id: string) {
  const [row] = await database.select().from(appointments).where(eq(appointments.id, id));
  return row!;
}

describe('cancelAppointment', () => {
  it('cancels the patient’s appointment and frees the time', async () => {
    const result = await cancelAppointment({
      input: { appointmentId: THURSDAY },
      user: jonas,
      now,
    });

    expect(result).toEqual({ ok: true, data: { id: THURSDAY, hasChanged: true } });
    const row = await getAppointment(THURSDAY);
    expect(row).toMatchObject({ status: 'cancelled', cancelledBy: 'patient', version: 2 });
    expect(row.cancelledAt?.toISOString()).toBe('2027-01-11T11:00:00.000Z');

    // The exclusion constraint ignores cancelled rows, so someone else can book the time.
    await expect(
      database
        .insert(appointments)
        .values({ doctorId: LENA, patientId: mia.id, period: period('2027-01-14T09:40') }),
    ).resolves.toBeDefined();
  });

  it('blocks cancelling within 24 hours of the start', async () => {
    const result = await cancelAppointment({
      input: { appointmentId: TOMORROW_MORNING },
      user: jonas,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'CANCELLATION_WINDOW_CLOSED' });
    expect((await getAppointment(TOMORROW_MORNING)).status).toBe('booked');
  });

  it('allows cancelling exactly 24 hours before the start', async () => {
    const result = await cancelAppointment({
      input: { appointmentId: TOMORROW_MORNING },
      user: jonas,
      now: berlin('2027-01-11T10:20'),
    });

    expect(result.ok).toBe(true);
  });

  it('does not cancel a past appointment', async () => {
    const result = await cancelAppointment({
      input: { appointmentId: LAST_WEEK },
      user: jonas,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'CANCELLATION_WINDOW_CLOSED' });
  });

  it('treats cancelling twice as done', async () => {
    await cancelAppointment({ input: { appointmentId: THURSDAY }, user: jonas, now });
    const again = await cancelAppointment({
      input: { appointmentId: THURSDAY },
      user: jonas,
      now,
    });

    expect(again).toEqual({ ok: true, data: { id: THURSDAY, hasChanged: false } });
    expect((await getAppointment(THURSDAY)).version).toBe(2);
  });

  it('does not reveal or touch another patient’s appointment', async () => {
    const result = await cancelAppointment({
      input: { appointmentId: THURSDAY },
      user: mia,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    expect((await getAppointment(THURSDAY)).status).toBe('booked');
  });

  it('rejects signed-out visitors and doctors', async () => {
    const input = { appointmentId: THURSDAY };

    expect(await cancelAppointment({ input, user: null, now })).toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(await cancelAppointment({ input, user: lena, now })).toMatchObject({
      code: 'FORBIDDEN',
    });
    expect((await getAppointment(THURSDAY)).status).toBe('booked');
  });

  it('rejects a malformed id', async () => {
    const result = await cancelAppointment({
      input: { appointmentId: 'not-an-id' },
      user: jonas,
      now,
    });

    expect(result).toMatchObject({ ok: false, code: 'VALIDATION' });
  });
});

describe('listPatientAppointments', () => {
  it('lists only the patient’s own appointments, soonest first, with the doctor', async () => {
    await database
      .insert(appointments)
      .values({ doctorId: LENA, patientId: mia.id, period: period('2027-01-13T09:00') });

    const list = await listPatientAppointments(jonas.id);

    expect(list.map((item) => item.id)).toEqual([LAST_WEEK, TOMORROW_MORNING, THURSDAY]);
    expect(list[1]).toEqual({
      id: TOMORROW_MORNING,
      start: '2027-01-12T09:20:00Z',
      end: '2027-01-12T09:40:00Z',
      status: 'booked',
      version: 1,
      doctor: {
        id: LENA,
        slug: 'lena-hoffmann',
        displayName: 'Dr. Lena Hoffmann',
        specialtyName: 'General practice',
        address: 'Hauptstraße 41, 91054 Erlangen',
        city: 'Erlangen',
        practicePhone: '09131 555 0142',
        timeZone: BERLIN,
      },
    });
  });
});
