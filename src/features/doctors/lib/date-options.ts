import type { Temporal } from 'temporal-polyfill';
import { BOOKING_HORIZON_DAYS } from '@/shared/config/policies';
import { formatShortDate } from '@/shared/lib/format-date-time';

/** One choice of the "Available on" filter: an ISO date and how it reads. */
export type DateOption = { value: string; label: string };

/** Days offered in the date filter; later dates stay reachable through the URL. */
const OFFERED_DAYS = Math.min(14, BOOKING_HORIZON_DAYS);

/** Today, tomorrow and the following days in the practice time zone. */
export function listDateOptions(now: Temporal.Instant, timeZone: string): DateOption[] {
  const today = now.toZonedDateTimeISO(timeZone).toPlainDate();
  return Array.from({ length: OFFERED_DAYS }, (_, offset) => {
    const value = today.add({ days: offset }).toString();
    const prefix = offset === 0 ? 'Today, ' : offset === 1 ? 'Tomorrow, ' : '';
    return { value, label: `${prefix}${formatShortDate(value)}` };
  });
}

/** The label of a chosen date, also for dates outside the offered list. */
export function getDateLabel(value: string, options: readonly DateOption[]): string {
  return options.find((option) => option.value === value)?.label ?? formatShortDate(value);
}
