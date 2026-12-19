-- Double-booking is impossible at the database level (ADR 0003).
-- Two booked appointments may not overlap for the same doctor or for the same patient.
-- Ranges are half-open [start, end), so back-to-back slots do not overlap.
-- A violation raises SQLSTATE 23P01 (exclusion_violation), mapped to SLOT_TAKEN or
-- PATIENT_ALREADY_BOOKED in src/shared/db/map-database-error.ts.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_no_doctor_overlap"
  EXCLUDE USING gist ("doctor_id" WITH =, "period" WITH &&)
  WHERE ("status" = 'booked');
--> statement-breakpoint
ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_no_patient_overlap"
  EXCLUDE USING gist ("patient_id" WITH =, "period" WITH &&)
  WHERE ("status" = 'booked');
