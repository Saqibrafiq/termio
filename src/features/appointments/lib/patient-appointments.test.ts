import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  describeAppointmentLists,
  getRelativeDayLabel,
  groupPatientAppointments,
  moveAppointmentItem,
  type PatientAppointment,
} from './patient-appointments';

const BERLIN = 'Europe/Berlin';

function berlin(dateTime: string) {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(BERLIN).toInstant();
}

// Monday 11 January 2027, 12:00 in Berlin.
const now = berlin('2027-01-11T12:00');

let nextId = 1;

function appointment(
  start: string,
  overrides: Partial<Pick<PatientAppointment, 'status'>> = {},
): PatientAppointment {
  const startInstant = berlin(start);
  return {
    id: `appointment-${nextId++}`,
    start: startInstant.toString(),
    end: startInstant.add({ minutes: 20 }).toString(),
    status: 'booked',
    version: 1,
    doctor: {
      id: '00000000-0000-4000-8000-000000000003',
      slug: 'lena-hoffmann',
      displayName: 'Dr. Lena Hoffmann',
      specialtyName: 'General practice',
      address: 'Hauptstraße 41, 91054 Erlangen',
      city: 'Erlangen',
      practicePhone: '09131 555 0142',
      timeZone: BERLIN,
    },
    ...overrides,
  };
}

describe('getRelativeDayLabel', () => {
  const today = Temporal.PlainDate.from('2027-01-11');

  it.each([
    ['2027-01-11', 'Today'],
    ['2027-01-12', 'Tomorrow'],
    ['2027-01-14', 'In 3 days'],
    ['2027-01-17', 'In 6 days'],
    ['2027-01-18', null],
    ['2027-01-10', null],
  ])('labels %s as %s', (date, label) => {
    expect(getRelativeDayLabel(Temporal.PlainDate.from(date), today)).toBe(label);
  });
});

describe('groupPatientAppointments', () => {
  it('sorts appointments into upcoming, past and cancelled', () => {
    const lists = groupPatientAppointments(
      [
        appointment('2027-01-25T11:00'),
        appointment('2027-01-12T10:20'),
        appointment('2027-01-04T09:00'),
        appointment('2027-01-08T09:00'),
        appointment('2027-01-14T09:40', { status: 'cancelled' }),
      ],
      now,
    );

    expect(lists.upcoming.map((item) => item.date)).toEqual(['2027-01-12', '2027-01-25']);
    expect(lists.past.map((item) => item.date)).toEqual(['2027-01-08', '2027-01-04']);
    expect(lists.cancelled.map((item) => item.date)).toEqual(['2027-01-14']);
  });

  it('counts a booked appointment as past once it has ended', () => {
    const lists = groupPatientAppointments(
      [appointment('2027-01-11T11:40'), appointment('2027-01-11T11:50')],
      now,
    );

    expect(lists.past.map((item) => item.date)).toEqual(['2027-01-11']);
    expect(lists.upcoming).toHaveLength(1);
  });

  it('locks online changes within 24 hours of the start', () => {
    const lists = groupPatientAppointments(
      [appointment('2027-01-12T10:20'), appointment('2027-01-12T12:00')],
      now,
    );

    expect(lists.upcoming.map((item) => item.canChange)).toEqual([false, true]);
  });

  it('marks the next seven days and labels them', () => {
    const lists = groupPatientAppointments(
      [
        appointment('2027-01-12T10:20'),
        appointment('2027-01-17T10:00'),
        appointment('2027-01-18T10:00'),
      ],
      now,
    );

    expect(
      lists.upcoming.map(({ isThisWeek, relativeDay }) => ({ isThisWeek, relativeDay })),
    ).toEqual([
      { isThisWeek: true, relativeDay: 'Tomorrow' },
      { isThisWeek: true, relativeDay: 'In 6 days' },
      { isThisWeek: false, relativeDay: null },
    ]);
  });

  it('never offers changes for past or cancelled appointments', () => {
    const lists = groupPatientAppointments(
      [appointment('2027-01-04T09:00'), appointment('2027-01-20T09:00', { status: 'cancelled' })],
      now,
    );

    expect([...lists.past, ...lists.cancelled].some((item) => item.canChange)).toBe(false);
  });
});

describe('describeAppointmentLists', () => {
  it('names the next visit', () => {
    const lists = groupPatientAppointments(
      [appointment('2027-01-12T10:20'), appointment('2027-01-25T11:00')],
      now,
    );

    expect(describeAppointmentLists(lists)).toBe(
      '2 upcoming · your next visit is tomorrow at 10:20',
    );
  });

  it('uses the date when the next visit is further away', () => {
    const lists = groupPatientAppointments([appointment('2027-01-14T09:40')], now);

    expect(describeAppointmentLists(lists)).toBe(
      '1 upcoming · your next visit is on Thu 14 Jan at 09:40',
    );
  });

  it('counts past appointments when nothing is upcoming', () => {
    const lists = groupPatientAppointments([appointment('2027-01-04T09:00')], now);

    expect(describeAppointmentLists(lists)).toBe('No upcoming visits · 1 past appointment');
    expect(describeAppointmentLists(groupPatientAppointments([], now))).toBe(
      'No upcoming visits yet',
    );
  });
});

describe('moveAppointmentItem', () => {
  it('follows the new start for date, label and group', () => {
    const [item] = groupPatientAppointments([appointment('2027-01-14T09:40')], now).upcoming;
    const moved = moveAppointmentItem(
      item!,
      {
        start: berlin('2027-01-25T11:00').toString(),
        end: berlin('2027-01-25T11:20').toString(),
      },
      '2027-01-11',
    );

    expect(moved).toMatchObject({ date: '2027-01-25', relativeDay: null, isThisWeek: false });
  });
});
