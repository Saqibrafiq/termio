import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { addDays, getLocalToday, getWeekDates, getWeekStart } from './schedule-params';

describe('schedule dates', () => {
  it('reads today in the doctor’s time zone', () => {
    // 23:30 UTC on 11 January is already 12 January in Berlin.
    expect(getLocalToday(Temporal.Instant.from('2027-01-11T23:30:00Z'), 'Europe/Berlin')).toBe(
      '2027-01-12',
    );
  });

  it('finds the Monday and the seven days of a week', () => {
    expect(getWeekStart('2027-01-17')).toBe('2027-01-11');
    expect(getWeekStart('2027-01-11')).toBe('2027-01-11');
    expect(getWeekDates('2027-01-11')).toEqual([
      '2027-01-11',
      '2027-01-12',
      '2027-01-13',
      '2027-01-14',
      '2027-01-15',
      '2027-01-16',
      '2027-01-17',
    ]);
  });

  it('moves dates by days across months', () => {
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
    expect(addDays('2027-01-11', -7)).toBe('2027-01-04');
  });
});
