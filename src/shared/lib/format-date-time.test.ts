import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  formatDateRange,
  formatFullDate,
  formatLongDate,
  formatShortDate,
  formatTime,
  formatTimeZoneCity,
} from './format-date-time';

describe('date and time formatting', () => {
  it('formats a calendar date the same in every time zone', () => {
    expect(formatShortDate('2027-01-12')).toBe('Tue 12 Jan');
    expect(formatLongDate('2027-01-12')).toBe('Tuesday 12 January');
  });

  it('shows the wall-clock time in the given zone, 24-hour', () => {
    const instant = Temporal.Instant.from('2027-01-12T08:40:00Z');
    expect(formatTime(instant, 'Europe/Berlin')).toBe('09:40');
    expect(formatTime(instant, 'America/New_York')).toBe('03:40');
  });

  it('follows summer time', () => {
    expect(formatTime(Temporal.Instant.from('2027-07-01T12:00:00Z'), 'Europe/Berlin')).toBe(
      '14:00',
    );
  });
});

describe('confirmation labels', () => {
  it('formats a full date with the year', () => {
    expect(formatFullDate('2027-01-12')).toBe('Tuesday, 12 January 2027');
  });

  it('names the city of a time zone', () => {
    expect(formatTimeZoneCity('Europe/Berlin')).toBe('Berlin');
    expect(formatTimeZoneCity('America/New_York')).toBe('New York');
    expect(formatTimeZoneCity('UTC')).toBe('UTC');
  });
});

describe('date ranges', () => {
  it('shares the month and year within one month', () => {
    expect(formatDateRange('2027-01-11', '2027-01-17')).toBe('11 – 17 January 2027');
  });

  it('names both years when a week crosses the new year', () => {
    expect(formatDateRange('2026-12-28', '2027-01-03')).toBe('28 December 2026 – 3 January 2027');
  });

  it('names both months when a week crosses a month', () => {
    expect(formatDateRange('2027-01-25', '2027-01-31')).toBe('25 – 31 January 2027');
    expect(formatDateRange('2027-03-29', '2027-04-04')).toBe('29 March – 4 April 2027');
  });

  it('leaves the year out on request', () => {
    expect(formatDateRange('2027-01-11', '2027-01-17', { withYear: false })).toBe(
      '11 – 17 January',
    );
  });
});
