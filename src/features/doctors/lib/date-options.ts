import { Temporal } from 'temporal-polyfill';
import { BOOKING_HORIZON_DAYS } from '@/shared/config/policies';
import { formatShortDate } from '@/shared/lib/format-date-time';

/** The dates the "Available on" filter offers: today up to the booking horizon (ISO dates). */
export type DateRange = { today: string; lastDay: string };

/** Today and the last bookable day in the practice time zone. */
export function getDateRange(now: Temporal.Instant, timeZone: string): DateRange {
  const today = now.toZonedDateTimeISO(timeZone).toPlainDate();
  return {
    today: today.toString(),
    lastDay: today.add({ days: BOOKING_HORIZON_DAYS }).toString(),
  };
}

/** The ISO date after `today`. */
export function getTomorrow(today: string): string {
  return Temporal.PlainDate.from(today).add({ days: 1 }).toString();
}

/** How a chosen date reads: "Today, Sat 19 Dec", "Tomorrow, Sun 20 Dec" or "Tue 12 Jan". */
export function getDateLabel(value: string, today: string): string {
  const date = formatShortDate(value);
  if (value === today) return `Today, ${date}`;
  if (value === getTomorrow(today)) return `Tomorrow, ${date}`;
  return date;
}
