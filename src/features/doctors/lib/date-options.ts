import type { Temporal } from 'temporal-polyfill';
import { BOOKING_HORIZON_DAYS } from '@/shared/config/policies';
import type { DateRange } from './date-label';

/** Today, tomorrow and the last bookable day in the practice time zone. */
export function getDateRange(now: Temporal.Instant, timeZone: string): DateRange {
  const today = now.toZonedDateTimeISO(timeZone).toPlainDate();
  return {
    today: today.toString(),
    tomorrow: today.add({ days: 1 }).toString(),
    lastDay: today.add({ days: BOOKING_HORIZON_DAYS }).toString(),
  };
}
