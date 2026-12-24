import { createLoader, parseAsString, type inferParserType } from 'nuqs/server';
import { Temporal } from 'temporal-polyfill';
import { parseAsPlainDate } from '@/shared/lib/url-parsers';

/**
 * The portal's view lives in the URL: `?date=` (the day on Today), `?week=` (any day of the
 * shown week) and `?appointment=` (the appointment open in the side sheet).
 */
export const scheduleParsers = {
  date: parseAsPlainDate,
  week: parseAsPlainDate,
  appointment: parseAsString,
};

export const loadScheduleParams = createLoader(scheduleParsers);

export type ScheduleParams = inferParserType<typeof scheduleParsers>;

/** Today in the doctor's time zone, as an ISO date. */
export function getLocalToday(now: Temporal.Instant, timeZone: string): string {
  return now.toZonedDateTimeISO(timeZone).toPlainDate().toString();
}

/** Monday of the week that contains a date. */
export function getWeekStart(date: string): string {
  const day = Temporal.PlainDate.from(date);
  return day.subtract({ days: day.dayOfWeek - 1 }).toString();
}

/** The seven dates Monday to Sunday from a week start. */
export function getWeekDates(weekStart: string): string[] {
  const monday = Temporal.PlainDate.from(weekStart);
  return Array.from({ length: 7 }, (_, index) => monday.add({ days: index }).toString());
}

/** A date moved by whole days ("2027-01-12" + 7). */
export function addDays(date: string, days: number): string {
  return Temporal.PlainDate.from(date).add({ days }).toString();
}
