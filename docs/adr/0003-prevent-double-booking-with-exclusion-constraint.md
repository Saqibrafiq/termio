# 0003: Prevent double-booking with a Postgres exclusion constraint

- Status: accepted
- Date: 2026-12-19

## Context

The product promise is that a slot can never be booked twice. Two patients can press "Book" for the same slot within milliseconds of each other, on different server instances. A check in the UI or a "check, then insert" in a Server Action cannot guarantee this: both requests can read "free" before either writes.

## Decision

Store each appointment's time as a half-open `tstzrange` `[start, end)` and let Postgres reject overlaps:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE appointments ADD CONSTRAINT appointments_no_doctor_overlap
  EXCLUDE USING gist (doctor_id WITH =, period WITH &&) WHERE (status = 'booked');

ALTER TABLE appointments ADD CONSTRAINT appointments_no_patient_overlap
  EXCLUDE USING gist (patient_id WITH =, period WITH &&) WHERE (status = 'booked');
```

The constraints live in a custom drizzle-kit migration (`0001_add_appointment_overlap_constraints.sql`), because Drizzle's schema API cannot express them. A violation raises SQLSTATE `23P01`; `mapDatabaseError` turns it into `SLOT_TAKEN` (doctor constraint) or `PATIENT_ALREADY_BOOKED` (patient constraint), and the booking action returns that as a typed result. The app may still check availability first to give fast feedback, but the constraint is the guarantee.

## Alternatives

- **Unique index on `(doctor_id, start)`:** simple, but only catches identical starts. It misses partial overlaps, which happen when a doctor changes slot length.
- **Application lock or `SELECT … FOR UPDATE`:** needs every write path to remember the lock, and an empty range has no row to lock.
- **`SERIALIZABLE` transactions:** correct, but turn conflicts into retry loops in every action and are easy to weaken by accident.

## Consequences

- Correctness holds for every write path, including scripts and future admin tools.
- Cancelled appointments drop out of the constraint (`WHERE status = 'booked'`), so a cancelled slot is free again.
- Back-to-back slots are allowed because the ranges are half-open.
- Integration tests run against real Postgres, including two simultaneous inserts for one slot, where exactly one succeeds.
- The project depends on Postgres (`btree_gist` ships with Postgres and is available on Neon).
