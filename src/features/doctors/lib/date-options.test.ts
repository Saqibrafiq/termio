import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { getDateLabel, listDateOptions } from './date-options';

describe('listDateOptions', () => {
  // Saturday 19 December 2026, 23:30 in Berlin (22:30 UTC).
  const now = Temporal.Instant.from('2026-12-19T22:30:00Z');

  it('starts today in the practice time zone and offers two weeks', () => {
    const options = listDateOptions(now, 'Europe/Berlin');
    expect(options).toHaveLength(14);
    expect(options.slice(0, 3)).toEqual([
      { value: '2026-12-19', label: 'Today, Sat 19 Dec' },
      { value: '2026-12-20', label: 'Tomorrow, Sun 20 Dec' },
      { value: '2026-12-21', label: 'Mon 21 Dec' },
    ]);
  });

  it('crosses midnight by zone, not by UTC', () => {
    const late = Temporal.Instant.from('2026-12-19T23:30:00Z');
    expect(listDateOptions(late, 'Europe/Berlin')[0]?.value).toBe('2026-12-20');
  });
});

describe('getDateLabel', () => {
  it('uses the option label, or formats a date outside the list', () => {
    const options = [{ value: '2026-12-19', label: 'Today, Sat 19 Dec' }];
    expect(getDateLabel('2026-12-19', options)).toBe('Today, Sat 19 Dec');
    expect(getDateLabel('2027-01-12', options)).toBe('Tue 12 Jan');
  });
});
