import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  describeDay,
  describeTimeUntil,
  getBookedPercent,
  getDoctorSurname,
  getGreeting,
  getShortPatientName,
  getWeekLabel,
} from './describe-schedule';
import type { ScheduleDay, ScheduleEntry } from './schedule-types';

function entry(time: string, state: ScheduleEntry['state']): ScheduleEntry {
  const [hours, minutes] = time.split(':').map(Number);
  const startMinute = (hours ?? 0) * 60 + (minutes ?? 0);
  return {
    id: time,
    start: `2027-01-12T${time}:00Z`,
    end: `2027-01-12T${time}:00Z`,
    status: 'booked',
    reason: null,
    patientName: 'Jonas Weber',
    bookedAt: '2027-01-01T10:00:00Z',
    earlierVisits: 0,
    lastVisitAt: null,
    startMinute,
    endMinute: startMinute + 20,
    time,
    state,
  };
}

const day: ScheduleDay = {
  date: '2027-01-12',
  openRanges: [
    { startMinute: 480, endMinute: 720 },
    { startMinute: 840, endMinute: 1080 },
  ],
  isAway: false,
  blocks: [{ kind: 'break', startMinute: 720, endMinute: 840 }],
  entries: [entry('09:40', 'done'), entry('10:20', 'next'), entry('16:00', 'upcoming')],
  bookedCount: 3,
  capacity: 20,
  cancelledCount: 0,
  freeTimes: [],
};

describe('describeDay', () => {
  it('summarises what is left, the lunch break and the last visit', () => {
    expect(describeDay(day)).toBe('2 patients to go · lunch at 12:00 · last visit 16:00');
  });

  it('says when every visit is done', () => {
    const done = {
      ...day,
      entries: day.entries.map((item) => ({ ...item, state: 'done' as const })),
    };
    expect(describeDay(done)).toBe('All visits done · lunch at 12:00 · last visit 16:00');
  });

  it('describes closed days, days away and days without bookings', () => {
    expect(describeDay({ ...day, openRanges: [], entries: [], blocks: [] })).toBe(
      'Practice closed',
    );
    expect(describeDay({ ...day, isAway: true, entries: [] })).toBe('Time off');
    expect(describeDay({ ...day, entries: [] })).toBe('No appointments booked');
  });
});

describe('describeTimeUntil', () => {
  const next = entry('10:20', 'next');

  it('counts down in minutes, then hours', () => {
    expect(describeTimeUntil(next, Temporal.Instant.from('2027-01-12T10:08:00Z'))).toBe(
      'in 12 min',
    );
    expect(describeTimeUntil(next, Temporal.Instant.from('2027-01-12T08:15:00Z'))).toBe(
      'in 2 h 5 min',
    );
    expect(describeTimeUntil(next, Temporal.Instant.from('2027-01-12T09:20:00Z'))).toBe('in 1 h');
  });

  it('says now once it has started', () => {
    expect(describeTimeUntil(next, Temporal.Instant.from('2027-01-12T10:25:00Z'))).toBe('now');
  });
});

describe('names and labels', () => {
  it('greets by time of day', () => {
    expect(getGreeting(8)).toBe('Good morning');
    expect(getGreeting(12)).toBe('Good afternoon');
    expect(getGreeting(19)).toBe('Good evening');
  });

  it('shortens names', () => {
    expect(getDoctorSurname('Dr. Lena Hoffmann')).toBe('Dr. Hoffmann');
    expect(getShortPatientName('Sabine Krause (Demo)')).toBe('S. Krause');
    expect(getShortPatientName('Ahmet')).toBe('Ahmet');
  });

  it('works out the booked share and the ISO week', () => {
    expect(getBookedPercent({ bookedCount: 11, capacity: 12 })).toBe(92);
    expect(getBookedPercent({ bookedCount: 0, capacity: 0 })).toBe(0);
    expect(getBookedPercent({ bookedCount: 2, capacity: 0 })).toBe(100);
    expect(getWeekLabel('2027-01-11')).toBe('Week 2');
  });
});
