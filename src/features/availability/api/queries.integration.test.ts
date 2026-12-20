import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  appointments,
  availabilityRules,
  doctors,
  specialties,
  timeOffPeriods,
  user,
} from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import {
  countFreeSlots,
  findNextAvailableDays,
  listDoctorSlots,
  listDoctorWeek,
  listWeeklyRules,
} from './queries';

const { database, close } = createTestDatabase({ maxConnections: 2 });

const BERLIN = 'Europe/Berlin';
const LENA = '00000000-0000-4000-8000-000000000001';
const FELIX = '00000000-0000-4000-8000-000000000002';
const CLOSED = '00000000-0000-4000-8000-000000000003';

function berlin(dateTime: string) {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(BERLIN).toInstant();
}

function localTimes(slots: { start: Temporal.Instant }[]) {
  return slots.map((slot) =>
    slot.start.toZonedDateTimeISO(BERLIN).toPlainTime().toString().slice(0, 5),
  );
}

// Monday 11 January 2027, 07:00 in Berlin.
const now = berlin('2027-01-11T07:00');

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
    {
      ...base,
      id: CLOSED,
      slug: 'clara-weiss',
      displayName: 'Dr. Clara Weiß',
      avatarSeed: 'cw',
      practiceName: 'Praxis Weiß',
    },
  ]);
  const weekdays = [1, 2, 3, 4, 5];
  await database.insert(availabilityRules).values([
    ...weekdays.map((weekday) => ({
      doctorId: LENA,
      weekday,
      startLocal: '08:00',
      endLocal: '10:00',
      validFrom: '2026-01-01',
    })),
    // Felix works Thursdays only.
    {
      doctorId: FELIX,
      weekday: 4,
      startLocal: '14:00',
      endLocal: '16:00',
      validFrom: '2026-01-01',
    },
  ]);
  await database.insert(user).values([
    { id: 'patient-1', name: 'Jonas Weber (Demo)', email: 'jonas@demo.termio.invalid' },
    { id: 'patient-2', name: 'Mia Krüger (Demo)', email: 'mia@demo.termio.invalid' },
  ]);
  await database.insert(appointments).values([
    {
      doctorId: LENA,
      patientId: 'patient-1',
      period: { start: berlin('2027-01-12T08:20'), end: berlin('2027-01-12T08:40') },
    },
    {
      doctorId: LENA,
      patientId: 'patient-2',
      period: { start: berlin('2027-01-12T09:00'), end: berlin('2027-01-12T09:20') },
      status: 'cancelled',
      cancelledBy: 'patient',
    },
  ]);
});

afterAll(async () => {
  await close();
});

describe('listDoctorSlots', () => {
  it('returns free slots, leaving out booked ones but not cancelled ones', async () => {
    const slots = await listDoctorSlots({
      doctorId: LENA,
      from: berlin('2027-01-12T00:00'),
      to: berlin('2027-01-13T00:00'),
      now,
    });
    expect(localTimes(slots)).toEqual(['08:00', '08:40', '09:00', '09:20', '09:40']);
  });

  it('leaves out slots during time off', async () => {
    await database.insert(timeOffPeriods).values({
      doctorId: LENA,
      period: { start: berlin('2027-01-12T00:00'), end: berlin('2027-01-13T00:00') },
    });
    const slots = await listDoctorSlots({
      doctorId: LENA,
      from: berlin('2027-01-12T00:00'),
      to: berlin('2027-01-13T00:00'),
      now,
    });
    expect(slots).toEqual([]);
  });

  it('returns nothing for an unknown doctor', async () => {
    const slots = await listDoctorSlots({
      doctorId: '00000000-0000-4000-8000-000000000999',
      from: berlin('2027-01-12T00:00'),
      to: berlin('2027-01-13T00:00'),
      now,
    });
    expect(slots).toEqual([]);
  });
});

describe('findNextAvailableDays', () => {
  it('finds each doctor’s first free day with all of that day’s slots', async () => {
    const days = await findNextAvailableDays({ doctorIds: [LENA, FELIX], now });
    // Monday 08:00–10:00 is inside the two-hour lead time except 09:00 onwards.
    expect(days.get(LENA)?.date).toBe('2027-01-11');
    expect(localTimes(days.get(LENA)!.slots)).toEqual(['09:00', '09:20', '09:40']);
    expect(days.get(FELIX)?.date).toBe('2027-01-14');
    expect(localTimes(days.get(FELIX)!.slots)).toEqual(['14:00', '14:30', '15:00', '15:30']);
  });

  it('skips a day blocked by time off', async () => {
    await database.insert(timeOffPeriods).values({
      doctorId: FELIX,
      period: { start: berlin('2027-01-14T00:00'), end: berlin('2027-01-15T00:00') },
    });
    const days = await findNextAvailableDays({ doctorIds: [FELIX], now });
    expect(days.get(FELIX)?.date).toBe('2027-01-21');
  });

  it('leaves out doctors with no free time within the horizon', async () => {
    const days = await findNextAvailableDays({ doctorIds: [CLOSED], now });
    expect(days.has(CLOSED)).toBe(false);
  });

  it('searches only inside the given window', async () => {
    const within = { from: berlin('2027-01-13T00:00'), to: berlin('2027-01-14T00:00') };
    const days = await findNextAvailableDays({ doctorIds: [LENA, FELIX], now, within });
    expect(days.get(LENA)?.date).toBe('2027-01-13');
    expect(localTimes(days.get(LENA)!.slots)).toEqual([
      '08:00',
      '08:20',
      '08:40',
      '09:00',
      '09:20',
      '09:40',
    ]);
    // Felix only works on Thursdays.
    expect(days.has(FELIX)).toBe(false);
  });

  it('cuts the free day at the end of the window', async () => {
    const within = { from: now, to: berlin('2027-01-11T09:30') };
    const days = await findNextAvailableDays({ doctorIds: [LENA], now, within });
    expect(localTimes(days.get(LENA)!.slots)).toEqual(['09:00']);
  });

  it('finds nothing in an empty or past window', async () => {
    const past = { from: berlin('2027-01-04T00:00'), to: berlin('2027-01-05T00:00') };
    expect((await findNextAvailableDays({ doctorIds: [LENA], now, within: past })).size).toBe(0);
  });

  it('returns an empty map for no doctors', async () => {
    expect((await findNextAvailableDays({ doctorIds: [], now })).size).toBe(0);
  });
});

describe('countFreeSlots', () => {
  it('counts the free slots of every doctor in the range', async () => {
    // Tuesday 12 January: Lena has 6 slots, one of them booked (the cancelled one is free).
    // Felix only works on Thursdays.
    const count = await countFreeSlots({
      now,
      from: berlin('2027-01-12T00:00'),
      to: berlin('2027-01-13T00:00'),
    });
    expect(count).toBe(5);
  });

  it('never counts slots inside the booking lead time', async () => {
    // Monday 11 January 07:00: only 09:00, 09:20 and 09:40 are bookable.
    const count = await countFreeSlots({ now, from: now, to: berlin('2027-01-12T00:00') });
    expect(count).toBe(3);
  });

  it('is zero for an empty range', async () => {
    expect(await countFreeSlots({ now, from: now, to: now })).toBe(0);
  });
});

describe('listDoctorWeek', () => {
  it('returns Monday to Sunday with booked times marked as taken', async () => {
    const week = await listDoctorWeek({
      doctorId: LENA,
      weekStart: Temporal.PlainDate.from('2027-01-11'),
      now,
    });
    expect(week?.timeZone).toBe(BERLIN);
    expect(week?.days.map((day) => day.slots.length)).toEqual([3, 6, 6, 6, 6, 0, 0]);
    const tuesday = week?.days[1]?.slots ?? [];
    expect(tuesday.filter((slot) => slot.isTaken).map((slot) => slot.start)).toEqual([
      berlin('2027-01-12T08:20').toString(),
    ]);
  });

  it('returns null for an unknown doctor', async () => {
    const week = await listDoctorWeek({
      doctorId: '00000000-0000-4000-8000-000000000999',
      weekStart: Temporal.PlainDate.from('2027-01-11'),
      now,
    });
    expect(week).toBeNull();
  });
});

describe('listWeeklyRules', () => {
  it('returns the rules in force on the date', async () => {
    await database.insert(availabilityRules).values({
      doctorId: FELIX,
      weekday: 1,
      startLocal: '08:00',
      endLocal: '12:00',
      validFrom: '2026-01-01',
      validUntil: '2026-12-31',
    });
    const rules = await listWeeklyRules({
      doctorId: FELIX,
      date: Temporal.PlainDate.from('2027-01-12'),
    });
    expect(rules).toEqual([
      {
        weekday: 4,
        startLocal: '14:00:00',
        endLocal: '16:00:00',
        validFrom: '2026-01-01',
        validUntil: null,
      },
    ]);
  });
});
