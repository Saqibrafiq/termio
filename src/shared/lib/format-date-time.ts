import type { Temporal } from 'temporal-polyfill';

/** British English gives the day-month order used across the app: "Tue 12 Jan". */
const LOCALE = 'en-GB';

const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string, options: Intl.DateTimeFormatOptions) {
  const key = `${timeZone}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(LOCALE, { ...options, timeZone });
    formatters.set(key, formatter);
  }
  return formatter;
}

/** Noon UTC on an ISO calendar date, so formatting it in UTC never shifts the day. */
function calendarDateToDate(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00Z`);
}

/** `2027-01-12` → "Tue 12 Jan". */
export function formatShortDate(isoDate: string): string {
  return getFormatter('UTC', { weekday: 'short', day: 'numeric', month: 'short' }).format(
    calendarDateToDate(isoDate),
  );
}

/** `2027-01-12` → "Tuesday 12 January", for accessible names. */
export function formatLongDate(isoDate: string): string {
  return getFormatter('UTC', { weekday: 'long', day: 'numeric', month: 'long' }).format(
    calendarDateToDate(isoDate),
  );
}

/** Wall-clock time of an instant in a time zone, 24-hour: "09:40". */
export function formatTime(instant: Temporal.Instant, timeZone: string): string {
  return getFormatter(timeZone, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    new Date(instant.epochMilliseconds),
  );
}

/** `2027-01` → "January 2027", for calendar headings. */
export function formatMonthYear(isoYearMonth: string): string {
  return getFormatter('UTC', { month: 'long', year: 'numeric' }).format(
    calendarDateToDate(`${isoYearMonth}-01`),
  );
}

/** `2027-01-12` → "Tuesday, 12 January 2027", for confirmations. */
export function formatFullDate(isoDate: string): string {
  return getFormatter('UTC', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(calendarDateToDate(isoDate));
}

/** `Europe/Berlin` → "Berlin", for labels such as "Times shown in Berlin time". */
export function formatTimeZoneCity(timeZone: string): string {
  return (timeZone.split('/').at(-1) ?? timeZone).replaceAll('_', ' ');
}

function dayMonth(isoDate: string): string {
  return getFormatter('UTC', { day: 'numeric', month: 'long' }).format(calendarDateToDate(isoDate));
}

/**
 * Two ISO dates as one range, sharing what they have in common: "11 – 17 January 2027",
 * "28 December 2026 – 3 January 2027", or without the year "11 – 17 January". Built by hand
 * because `formatRange` spacing differs between ICU versions.
 */
export function formatDateRange(
  startIsoDate: string,
  endIsoDate: string,
  { withYear = true }: { withYear?: boolean } = {},
): string {
  const [startYear, startMonth] = startIsoDate.split('-');
  const [endYear, endMonth] = endIsoDate.split('-');
  const yearSuffix = (year: string | undefined) => (withYear ? ` ${year}` : '');
  const end = `${dayMonth(endIsoDate)}${yearSuffix(endYear)}`;
  if (startYear !== endYear) return `${dayMonth(startIsoDate)}${yearSuffix(startYear)} – ${end}`;
  if (startMonth !== endMonth) return `${dayMonth(startIsoDate)} – ${end}`;
  return `${Number(startIsoDate.slice(8))} – ${end}`;
}
