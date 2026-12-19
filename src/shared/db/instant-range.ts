import { Temporal } from 'temporal-polyfill';

/** A half-open time range [start, end) in UTC, stored as Postgres `tstzrange`. */
export type InstantRange = { start: Temporal.Instant; end: Temporal.Instant };

/** `[start,end)` in the format Postgres accepts for `tstzrange`. */
export function serializeInstantRange({ start, end }: InstantRange): string {
  if (Temporal.Instant.compare(start, end) >= 0) {
    throw new RangeError(`Range start ${start} must be before its end ${end}`);
  }
  return `[${start.toString()},${end.toString()})`;
}

function parseBound(bound: string): Temporal.Instant {
  // Postgres prints `2027-01-12 09:20:00+00` (quoted); Temporal wants `T` and a full offset.
  const normalized = bound
    .replaceAll('"', '')
    .trim()
    .replace(' ', 'T')
    .replace(/([+-]\d{2})$/, '$1:00');
  return Temporal.Instant.from(normalized);
}

/** Reads a `tstzrange` as Postgres returns it, for example `["2027-01-12 09:20:00+00","2027-01-12 09:40:00+00")`. */
export function parseInstantRange(value: string): InstantRange {
  const match = /^\[(.+),(.+)\)$/.exec(value.trim());
  if (!match?.[1] || !match[2]) {
    throw new RangeError(`Expected a closed-open tstzrange like [a,b), got ${value}`);
  }
  return { start: parseBound(match[1]), end: parseBound(match[2]) };
}
