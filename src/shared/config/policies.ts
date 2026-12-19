import { Temporal } from 'temporal-polyfill';

/**
 * Booking rules, in one place (PLAN §3). Functions take `now` so they stay pure.
 */

/** Earliest bookable slot: this many hours from now. */
export const MIN_BOOKING_LEAD_HOURS = 2;
/** Latest bookable slot: this many days from now. */
export const BOOKING_HORIZON_DAYS = 60;
/** Patients can cancel or reschedule until this many hours before the start. */
export const CANCELLATION_WINDOW_HOURS = 24;
/** Upcoming appointments a patient may hold at once (keeps the demo tidy). */
export const MAX_UPCOMING_APPOINTMENTS_PER_PATIENT = 3;

export function getEarliestBookableStart(now: Temporal.Instant): Temporal.Instant {
  return now.add({ hours: MIN_BOOKING_LEAD_HOURS });
}

export function getLatestBookableStart(now: Temporal.Instant): Temporal.Instant {
  return now.add({ hours: BOOKING_HORIZON_DAYS * 24 });
}

/** True if a slot starting at `start` may be booked at `now`. */
export function isBookableStart(start: Temporal.Instant, now: Temporal.Instant): boolean {
  return (
    Temporal.Instant.compare(start, getEarliestBookableStart(now)) >= 0 &&
    Temporal.Instant.compare(start, getLatestBookableStart(now)) <= 0
  );
}

/** Patients may cancel or reschedule only while the start is at least 24 hours away. */
export function canPatientChangeAppointment(
  start: Temporal.Instant,
  now: Temporal.Instant,
): boolean {
  return Temporal.Instant.compare(start, now.add({ hours: CANCELLATION_WINDOW_HOURS })) >= 0;
}

export function hasReachedUpcomingAppointmentLimit(upcomingCount: number): boolean {
  return upcomingCount >= MAX_UPCOMING_APPOINTMENTS_PER_PATIENT;
}
