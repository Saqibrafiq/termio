# 0004: Store appointments as UTC ranges and weekly rules in local time, and compute with Temporal

- Status: accepted
- Date: 2026-12-19

## Context

Doctors think in local wall-clock hours ("Mondays 08:00–12:00"), which must stay the same across daylight-saving changes. Appointments are fixed moments that patients in other time zones must see correctly. JavaScript `Date` mixes the local zone of the machine into its arithmetic, which makes DST bugs easy to write and hard to test.

## Decision

- Weekly availability rules store `weekday`, `start_local` and `end_local` as `time` columns, plus the doctor's IANA `timezone` (default `Europe/Berlin`).
- Appointments and time off store `tstzrange` values in UTC. The database session time zone is UTC, so values always come back with a `+00` offset.
- All date and time logic uses Temporal (`temporal-polyfill`). Drizzle maps `tstzrange` to `{ start, end }` of `Temporal.Instant` through a custom column type.
- Pure logic never reads the clock: `now` is passed in. This applies to slot generation and to the seed, which places the demo doctor's calendar relative to the week of `now`.
- Display uses `Intl.DateTimeFormat` in the patient's zone, labelled with the doctor's zone when they differ.

## Alternatives

- **Rules as UTC times:** a Monday 08:00 rule would move to 07:00 or 09:00 local time twice a year.
- **`Date` plus date-fns-tz:** works, but time zone handling is easy to forget, and the API does not separate "instant" from "wall-clock time".
- **Separate `start_at`/`end_at` columns:** familiar, but the exclusion constraint (ADR 0003) needs a range type, and two columns allow `end < start`.

## Consequences

- Slot generation converts each local date and rule to instants in the doctor's zone, so DST gaps and overlaps are handled by Temporal and covered by unit tests.
- One small adapter (`instant-range.ts`) is the only place that reads and writes the range text format.
- The polyfill adds about 20 KB gzip wherever Temporal reaches client code; most use is on the server.
