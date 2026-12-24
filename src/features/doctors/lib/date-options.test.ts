import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { getDateRange } from './date-options';

describe('getDateRange', () => {
  it('runs from today in the practice time zone to the booking horizon', () => {
    // Saturday 19 December 2026, 23:30 in Berlin (22:30 UTC).
    const now = Temporal.Instant.from('2026-12-19T22:30:00Z');
    expect(getDateRange(now, 'Europe/Berlin')).toEqual({
      today: '2026-12-19',
      tomorrow: '2026-12-20',
      lastDay: '2027-02-17',
    });
  });

  it('crosses midnight by zone, not by UTC', () => {
    const late = Temporal.Instant.from('2026-12-19T23:30:00Z');
    expect(getDateRange(late, 'Europe/Berlin').today).toBe('2026-12-20');
  });

  it('finds tomorrow across a year end', () => {
    const now = Temporal.Instant.from('2026-12-31T12:00:00Z');
    expect(getDateRange(now, 'Europe/Berlin').tomorrow).toBe('2027-01-01');
  });
});
