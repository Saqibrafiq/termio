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
/** Appointment lengths a doctor can choose, in minutes. */
export const SLOT_LENGTH_OPTIONS_MINUTES = [15, 20, 30] as const;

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

/** Reminder emails go out this many hours before the start (the hourly job sends them). */
export const REMINDER_LEAD_HOURS = 24;

/**
 * A booked appointment gets a reminder once it is less than 24 hours away, if it was booked
 * further ahead than that (a booking made for tomorrow already has a fresh confirmation).
 * A late job run still sends it, as long as the appointment hasn't started.
 */
export function isReminderDue({
  start,
  bookedAt,
  now,
}: {
  start: Temporal.Instant;
  bookedAt: Temporal.Instant;
  now: Temporal.Instant;
}): boolean {
  const remindFrom = start.subtract({ hours: REMINDER_LEAD_HOURS });
  return (
    Temporal.Instant.compare(now, remindFrom) >= 0 &&
    Temporal.Instant.compare(now, start) < 0 &&
    Temporal.Instant.compare(bookedAt, remindFrom) <= 0
  );
}

export type RateLimit = { maxAttempts: number; windowMinutes: number };

/**
 * Attempts allowed per fixed window. Demo login is counted per visitor address (each
 * "Continue as patient" creates a user), booking per signed-in patient.
 */
export const RATE_LIMITS = {
  demoLogin: { maxAttempts: 10, windowMinutes: 10 },
  booking: { maxAttempts: 10, windowMinutes: 10 },
} as const satisfies Record<string, RateLimit>;

/** Start of the fixed window that `now` falls in. Windows line up with the Unix epoch. */
export function getRateLimitWindowStart(now: Temporal.Instant, limit: RateLimit): Temporal.Instant {
  const windowMilliseconds = limit.windowMinutes * 60_000;
  const start = Math.floor(now.epochMilliseconds / windowMilliseconds) * windowMilliseconds;
  return Temporal.Instant.fromEpochMilliseconds(start);
}

/** Whole minutes until the window that `now` falls in ends, at least 1. */
export function getRateLimitRetryMinutes(now: Temporal.Instant, limit: RateLimit): number {
  const end = getRateLimitWindowStart(now, limit).add({ minutes: limit.windowMinutes });
  return Math.max(1, Math.ceil(now.until(end).total({ unit: 'minutes' })));
}
