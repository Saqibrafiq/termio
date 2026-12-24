import { formatShortDate } from '@/shared/lib/format-date-time';

/** The dates the "Available on" filter offers: today up to the booking horizon (ISO dates). */
export type DateRange = { today: string; tomorrow: string; lastDay: string };

/**
 * How a chosen date reads: "Today, Sat 19 Dec", "Tomorrow, Sun 20 Dec" or "Tue 12 Jan". Kept
 * apart from date-options.ts so the search bar doesn't load Temporal.
 */
export function getDateLabel(value: string, range: DateRange): string {
  const date = formatShortDate(value);
  if (value === range.today) return `Today, ${date}`;
  if (value === range.tomorrow) return `Tomorrow, ${date}`;
  return date;
}
