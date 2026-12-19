import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { parseInstantRange, serializeInstantRange } from './instant-range';

const start = Temporal.Instant.from('2027-01-12T09:20:00Z');
const end = Temporal.Instant.from('2027-01-12T09:40:00Z');

describe('serializeInstantRange', () => {
  it('writes a closed-open range in UTC', () => {
    expect(serializeInstantRange({ start, end })).toBe(
      '[2027-01-12T09:20:00Z,2027-01-12T09:40:00Z)',
    );
  });

  it('rejects an empty or reversed range', () => {
    expect(() => serializeInstantRange({ start, end: start })).toThrow(RangeError);
    expect(() => serializeInstantRange({ start: end, end: start })).toThrow(RangeError);
  });
});

describe('parseInstantRange', () => {
  it('reads the format Postgres returns', () => {
    const range = parseInstantRange('["2027-01-12 09:20:00+00","2027-01-12 09:40:00+00")');
    expect(range.start.equals(start)).toBe(true);
    expect(range.end.equals(end)).toBe(true);
  });

  it('reads fractional seconds and non-UTC offsets', () => {
    const range = parseInstantRange('["2027-01-12 10:20:00.5+01","2027-01-12 10:40:00+01")');
    expect(range.start.toString()).toBe('2027-01-12T09:20:00.5Z');
    expect(range.end.equals(end)).toBe(true);
  });

  it('round-trips through serialize', () => {
    const range = parseInstantRange(serializeInstantRange({ start, end }));
    expect(range.start.equals(start) && range.end.equals(end)).toBe(true);
  });

  it('rejects ranges that are not closed-open', () => {
    expect(() => parseInstantRange('(2027-01-12 09:20:00+00,2027-01-12 09:40:00+00]')).toThrow(
      RangeError,
    );
  });
});
