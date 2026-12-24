import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import type { WeeklyRule } from '@/shared/lib/generate-slots';
import { buildSchedule, formatMinute, type ScheduleInput } from './build-schedule';
import type { ScheduleAppointment } from './schedule-types';

const BERLIN = 'Europe/Berlin';

function berlin(dateTime: string) {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(BERLIN).toInstant();
}

function rule(weekday: number, startLocal: string, endLocal: string): WeeklyRule {
  return { weekday, startLocal, endLocal, validFrom: '2026-01-01', validUntil: null };
}

function appointment(
  id: string,
  start: string,
  overrides: Partial<ScheduleAppointment> = {},
): ScheduleAppointment {
  const startInstant = berlin(start);
  return {
    id,
    start: startInstant.toString(),
    end: startInstant.add({ minutes: 20 }).toString(),
    status: 'booked',
    reason: null,
    patientName: `Patient ${id}`,
    bookedAt: '2027-01-01T10:00:00Z',
    earlierVisits: 0,
    lastVisitAt: null,
    ...overrides,
  };
}

function slot(start: string) {
  const startInstant = berlin(start);
  return { start: startInstant, end: startInstant.add({ minutes: 20 }) };
}

// Monday 11 and Tuesday 12 January 2027; now is Tuesday 10:08.
const base: ScheduleInput = {
  dates: ['2027-01-11', '2027-01-12'],
  timeZone: BERLIN,
  rules: [rule(1, '08:00', '12:00'), rule(1, '14:00', '18:00'), rule(2, '09:00', '13:00')],
  timeOff: [],
  appointments: [],
  capacity: [],
  free: [],
  now: berlin('2027-01-12T10:08'),
};

describe('buildSchedule', () => {
  it('marks past visits done and the first remaining one today as next', () => {
    const { days } = buildSchedule({
      ...base,
      appointments: [
        appointment('a', '2027-01-12T09:40'),
        appointment('b', '2027-01-12T10:20'),
        appointment('c', '2027-01-12T11:00'),
        appointment('d', '2027-01-11T08:00', { status: 'completed' }),
      ],
    });

    expect(days[1]!.entries.map((entry) => [entry.id, entry.time, entry.state])).toEqual([
      ['a', '09:40', 'done'],
      ['b', '10:20', 'next'],
      ['c', '11:00', 'upcoming'],
    ]);
    expect(days[0]!.entries[0]).toMatchObject({ state: 'done', startMinute: 480, endMinute: 500 });
  });

  it('treats an appointment in progress as next', () => {
    const { days } = buildSchedule({
      ...base,
      appointments: [appointment('a', '2027-01-12T10:00'), appointment('b', '2027-01-12T10:20')],
    });

    expect(days[1]!.entries.map((entry) => entry.state)).toEqual(['next', 'upcoming']);
  });

  it('leaves cancelled appointments out but counts them', () => {
    const { days } = buildSchedule({
      ...base,
      appointments: [
        appointment('a', '2027-01-12T11:00', { status: 'cancelled' }),
        appointment('b', '2027-01-12T11:20'),
      ],
    });

    expect(days[1]!.entries.map((entry) => entry.id)).toEqual(['b']);
    expect(days[1]!.cancelledCount).toBe(1);
    expect(days[1]!.bookedCount).toBe(1);
  });

  it('sizes the grid to the opening hours of every day, in whole hours', () => {
    expect(buildSchedule(base).grid).toEqual({ startMinute: 480, endMinute: 1080 });
  });

  it('draws breaks between opening hours and closed time around them', () => {
    const { days } = buildSchedule(base);

    expect(days[0]!.blocks).toEqual([{ kind: 'break', startMinute: 720, endMinute: 840 }]);
    expect(days[1]!.blocks).toEqual([
      { kind: 'closed', startMinute: 480, endMinute: 540 },
      { kind: 'closed', startMinute: 780, endMinute: 1080 },
    ]);
  });

  it('shows a day without opening hours as closed', () => {
    const { days } = buildSchedule({ ...base, dates: ['2027-01-16'] });

    expect(days[0]!.openRanges).toEqual([]);
    expect(days[0]!.blocks).toEqual([{ kind: 'closed', startMinute: 480, endMinute: 1080 }]);
  });

  it('places time off on the days it covers and notices a whole day away', () => {
    const { days } = buildSchedule({
      ...base,
      timeOff: [{ start: berlin('2027-01-11T15:00'), end: berlin('2027-01-13T00:00') }],
    });

    expect(days[0]!.blocks).toContainEqual({ kind: 'time-off', startMinute: 900, endMinute: 1080 });
    expect(days[0]!.isAway).toBe(false);
    expect(days[1]!.isAway).toBe(true);
  });

  it('counts capacity and lists free times per day', () => {
    const { days } = buildSchedule({
      ...base,
      capacity: [slot('2027-01-12T11:20'), slot('2027-01-12T11:40'), slot('2027-01-11T08:00')],
      free: [slot('2027-01-12T11:20')],
    });

    expect(days[1]!.capacity).toBe(2);
    expect(days[1]!.freeTimes).toEqual(['11:20']);
    expect(days[0]!.capacity).toBe(1);
  });

  it('keeps wall-clock minutes on the day clocks change', () => {
    // 28 March 2027: Berlin skips from 02:00 to 03:00.
    const { days } = buildSchedule({
      ...base,
      dates: ['2027-03-28'],
      rules: [rule(7, '09:00', '12:00')],
      appointments: [appointment('a', '2027-03-28T09:00')],
      now: berlin('2027-03-28T08:00'),
    });

    expect(days[0]!.entries[0]).toMatchObject({ startMinute: 540, time: '09:00' });
  });
});

describe('formatMinute', () => {
  it('formats minutes since midnight as a 24-hour time', () => {
    expect(formatMinute(0)).toBe('00:00');
    expect(formatMinute(750)).toBe('12:30');
  });
});
