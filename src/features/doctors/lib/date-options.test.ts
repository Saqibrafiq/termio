import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { getDateLabel, getDateRange, getTomorrow } from './date-options';

describe('getDateRange', () => {
  it('runs from today in the practice time zone to the booking horizon', () => {
    // Saturday 19 December 2026, 23:30 in Berlin (22:30 UTC).
    const now = Temporal.Instant.from('2026-12-19T22:30:00Z');
    expect(getDateRange(now, 'Europe/Berlin')).toEqual({
      today: '2026-12-19',
      lastDay: '2027-02-17',
    });
  });

  it('crosses midnight by zone, not by UTC', () => {
    const late = Temporal.Instant.from('2026-12-19T23:30:00Z');
    expect(getDateRange(late, 'Europe/Berlin').today).toBe('2026-12-20');
  });
});

describe('getDateLabel', () => {
  it('names today and tomorrow, and formats other dates', () => {
    expect(getDateLabel('2026-12-19', '2026-12-19')).toBe('Today, Sat 19 Dec');
    expect(getDateLabel('2026-12-20', '2026-12-19')).toBe('Tomorrow, Sun 20 Dec');
    expect(getDateLabel('2027-01-12', '2026-12-19')).toBe('Tue 12 Jan');
  });

  it('finds tomorrow across a year end', () => {
    expect(getTomorrow('2026-12-31')).toBe('2027-01-01');
  });
});
