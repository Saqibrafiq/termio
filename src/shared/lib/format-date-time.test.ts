import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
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
