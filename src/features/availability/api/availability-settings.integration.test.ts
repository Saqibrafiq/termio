import { asc, eq } from 'drizzle-orm';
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
import type { DayHours, SaveAvailabilityInput } from '../lib/availability-form';
import { getAvailabilityDoctor, getAvailabilitySettings } from './queries';
import { saveAvailability } from './save-availability';

const { database, close } = createTestDatabase({ maxConnections: 2 });

const BERLIN = 'Europe/Berlin';
const LENA = '00000000-0000-4000-8000-000000000001';
const PAUL = '00000000-0000-4000-8000-000000000002';
const LENAS_TIME_OFF = '00000000-0000-4000-8000-0000000000b1';
const PAULS_TIME_OFF = '00000000-0000-4000-8000-0000000000b2';
const PAST_TIME_OFF = '00000000-0000-4000-8000-0000000000b3';
const BOOKED_THURSDAY = '00000000-0000-4000-8000-0000000000c1';

const jonas: SessionUser = {
  id: 'patient-1',
  name: 'Jonas Weber (Demo)',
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

function wholeDays(from: string, to: string) {
  return {
    start: Temporal.PlainDate.from(from).toZonedDateTime(BERLIN).toInstant(),
    end: Temporal.PlainDate.from(to).add({ days: 1 }).toZonedDateTime(BERLIN).toInstant(),
  };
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

function week(overrides: Partial<Record<number, Partial<DayHours>>> = {}): DayHours[] {
  return [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    weekday,
    isOpen: weekday <= 5,
    ranges: weekday <= 5 ? [{ start: '08:00', end: '12:00' }] : [],
    ...overrides[weekday],
  }));
}

function save(input: Partial<SaveAvailabilityInput>, actor: SessionUser | null = lena) {
  return saveAvailability({
    input: { slotMinutes: 20, weeklyHours: null, newTimeOff: [], removedTimeOffIds: [], ...input },
    user: actor,
    now,
  });
}

beforeEach(async () => {
  await resetTestDatabase(database);
  await database.insert(user).values([
    { id: jonas.id, name: jonas.name, email: 'jonas@demo.termio.invalid', isDemo: true },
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
  await database.insert(availabilityRules).values([
    // Mondays 08:00–12:00 and 14:00–18:00, Thursdays 08:00–12:00, since last year.
    { doctorId: LENA, weekday: 1, startLocal: '14:00', endLocal: '18:00', validFrom: '2026-01-01' },
    { doctorId: LENA, weekday: 1, startLocal: '08:00', endLocal: '12:00', validFrom: '2026-01-01' },
    { doctorId: LENA, weekday: 4, startLocal: '08:00', endLocal: '12:00', validFrom: '2026-01-01' },
    // Paul's hours must never change when Lena saves.
    { doctorId: PAUL, weekday: 2, startLocal: '09:00', endLocal: '11:00', validFrom: '2026-01-01' },
  ]);
  await database.insert(timeOffPeriods).values([
    {
      id: LENAS_TIME_OFF,
      doctorId: LENA,
      period: wholeDays('2027-02-22', '2027-02-26'),
      reason: 'Winter holiday',
    },
    {
      id: PAST_TIME_OFF,
      doctorId: LENA,
      period: wholeDays('2027-01-04', '2027-01-05'),
      reason: null,
    },
    {
      id: PAULS_TIME_OFF,
      doctorId: PAUL,
      period: wholeDays('2027-03-01', '2027-03-01'),
      reason: null,
    },
  ]);
  await database.insert(appointments).values({
    id: BOOKED_THURSDAY,
    doctorId: LENA,
    patientId: jonas.id,
    period: { start: berlin('2027-01-14T09:00'), end: berlin('2027-01-14T09:20') },
  });
});

afterAll(async () => {
  await close();
});

function listRules(doctorId: string) {
  return database
    .select({
      weekday: availabilityRules.weekday,
      startLocal: availabilityRules.startLocal,
      endLocal: availabilityRules.endLocal,
      validFrom: availabilityRules.validFrom,
      validUntil: availabilityRules.validUntil,
    })
    .from(availabilityRules)
    .where(eq(availabilityRules.doctorId, doctorId))
    .orderBy(
      asc(availabilityRules.validFrom),
      asc(availabilityRules.weekday),
      asc(availabilityRules.startLocal),
    );
}

describe('getAvailabilitySettings', () => {
  it('returns the hours in force, future time off and booked appointments', async () => {
    const doctor = await getAvailabilityDoctor(lena.id);
    const settings = await getAvailabilitySettings({ doctor: doctor!, now });

    expect(settings).toMatchObject({ timeZone: BERLIN, slotMinutes: 20, today: '2027-01-12' });
    expect(settings.days[0]).toEqual({
      weekday: 1,
      isOpen: true,
      ranges: [
        { start: '08:00', end: '12:00' },
        { start: '14:00', end: '18:00' },
      ],
    });
    expect(settings.days[1]).toEqual({ weekday: 2, isOpen: false, ranges: [] });
    expect(settings.timeOff).toEqual([
      { id: LENAS_TIME_OFF, from: '2027-02-22', to: '2027-02-26', reason: 'Winter holiday' },
    ]);
    expect(settings.booked).toEqual([
      {
        id: BOOKED_THURSDAY,
        patientName: 'Jonas Weber (Demo)',
        start: berlin('2027-01-14T09:00').toString(),
        end: berlin('2027-01-14T09:20').toString(),
      },
    ]);
  });

  it('finds no doctor profile for a patient', async () => {
    expect(await getAvailabilityDoctor(jonas.id)).toBeNull();
  });
});

describe('saveAvailability', () => {
  it('applies new hours from today and keeps the old ones for past days', async () => {
    const result = await save({ weeklyHours: week({ 6: { isOpen: false } }) });

    expect(result).toEqual({ ok: true, data: { doctorId: LENA, slug: 'lena-hoffmann' } });
    const rules = await listRules(LENA);
    expect(rules.filter((rule) => rule.validFrom === '2026-01-01')).toHaveLength(3);
    expect(
      rules.every((rule) => rule.validFrom !== '2026-01-01' || rule.validUntil === '2027-01-11'),
    ).toBe(true);
    const current = rules.filter((rule) => rule.validFrom === '2027-01-12');
    expect(current.map((rule) => rule.weekday)).toEqual([1, 2, 3, 4, 5]);
    expect(current[0]).toMatchObject({
      startLocal: '08:00:00',
      endLocal: '12:00:00',
      validUntil: null,
    });
    expect(await listRules(PAUL)).toHaveLength(1);
  });

  it('replaces hours saved earlier the same day', async () => {
    await save({ weeklyHours: week() });
    await save({ weeklyHours: week({ 2: { isOpen: false }, 3: { isOpen: false } }) });

    const current = (await listRules(LENA)).filter((rule) => rule.validFrom === '2027-01-12');
    expect(current.map((rule) => rule.weekday)).toEqual([1, 4, 5]);
  });

  it('leaves the hours alone when they did not change', async () => {
    const before = await listRules(LENA);
    await save({ slotMinutes: 30 });
    expect(await listRules(LENA)).toEqual(before);
    const [doctor] = await database
      .select({ slotMinutes: doctors.slotMinutes })
      .from(doctors)
      .where(eq(doctors.id, LENA));
    expect(doctor?.slotMinutes).toBe(30);
  });

  it('adds and removes time off without touching booked appointments', async () => {
    const result = await save({
      newTimeOff: [{ from: '2027-01-14', to: '2027-01-15', reason: 'Medical conference, Munich' }],
      removedTimeOffIds: [LENAS_TIME_OFF],
    });

    expect(result.ok).toBe(true);
    const doctor = await getAvailabilityDoctor(lena.id);
    const settings = await getAvailabilitySettings({ doctor: doctor!, now });
    expect(settings.timeOff).toEqual([
      {
        id: expect.any(String),
        from: '2027-01-14',
        to: '2027-01-15',
        reason: 'Medical conference, Munich',
      },
    ]);
    const [booked] = await database
      .select({ status: appointments.status })
      .from(appointments)
      .where(eq(appointments.id, BOOKED_THURSDAY));
    expect(booked?.status).toBe('booked');
  });

  it('does not remove another doctor’s time off, and saves nothing then', async () => {
    const result = await save({
      weeklyHours: week(),
      removedTimeOffIds: [PAULS_TIME_OFF],
    });

    expect(result).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    expect(await database.select().from(timeOffPeriods)).toHaveLength(3);
    expect((await listRules(LENA)).every((rule) => rule.validUntil === null)).toBe(true);
  });

  it('rejects time off that starts in the past', async () => {
    const result = await save({
      newTimeOff: [{ from: '2027-01-11', to: '2027-01-12', reason: '' }],
    });
    expect(result).toMatchObject({ ok: false, code: 'VALIDATION' });
  });

  it('rejects overlapping hours', async () => {
    const result = await save({
      weeklyHours: week({
        1: {
          ranges: [
            { start: '08:00', end: '12:00' },
            { start: '11:00', end: '13:00' },
          ],
        },
      }),
    });
    expect(result).toMatchObject({
      ok: false,
      code: 'VALIDATION',
      message: 'Monday: 11:00–13:00 overlaps 08:00–12:00.',
    });
  });

  it('checks the session and the role', async () => {
    expect(await save({}, null)).toMatchObject({ ok: false, code: 'UNAUTHORIZED' });
    expect(await save({}, jonas)).toMatchObject({ ok: false, code: 'FORBIDDEN' });
  });
});
