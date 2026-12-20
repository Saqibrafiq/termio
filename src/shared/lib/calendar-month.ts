import { Temporal } from 'temporal-polyfill';

/** One row of a month grid, Monday first; days of the neighbouring months are null. */
export type CalendarWeek = Array<Temporal.PlainDate | null>;

/** The weeks of a month as shown in a calendar: Monday first, blanks outside the month. */
export function getMonthWeeks(month: Temporal.PlainYearMonth): CalendarWeek[] {
  const first = month.toPlainDate({ day: 1 });
  const cells: Array<Temporal.PlainDate | null> = Array.from(
    { length: first.dayOfWeek - 1 },
    () => null,
  );
  for (let day = 1; day <= month.daysInMonth; day += 1) {
    cells.push(month.toPlainDate({ day }));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

/** Keys that move focus in a date grid (WAI-ARIA date picker pattern). */
export type CalendarKey =
  'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'PageUp' | 'PageDown';

const CALENDAR_KEYS = new Set<string>([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

export function isCalendarKey(key: string): key is CalendarKey {
  return CALENDAR_KEYS.has(key);
}

/**
 * The date a key moves focus to: a day or a week either way, the start or end of the week,
 * or the same day a month (with Shift, a year) earlier or later.
 */
export function getKeyTargetDate(
  date: Temporal.PlainDate,
  key: CalendarKey,
  { isShiftPressed = false }: { isShiftPressed?: boolean } = {},
): Temporal.PlainDate {
  switch (key) {
    case 'ArrowLeft':
      return date.subtract({ days: 1 });
    case 'ArrowRight':
      return date.add({ days: 1 });
    case 'ArrowUp':
      return date.subtract({ days: 7 });
    case 'ArrowDown':
      return date.add({ days: 7 });
    case 'Home':
      return date.subtract({ days: date.dayOfWeek - 1 });
    case 'End':
      return date.add({ days: 7 - date.dayOfWeek });
    case 'PageUp':
      return date.subtract(isShiftPressed ? { years: 1 } : { months: 1 });
    case 'PageDown':
      return date.add(isShiftPressed ? { years: 1 } : { months: 1 });
  }
}

/** Keeps a date inside an inclusive range. */
export function clampDate(
  date: Temporal.PlainDate,
  min: Temporal.PlainDate,
  max: Temporal.PlainDate,
): Temporal.PlainDate {
  if (Temporal.PlainDate.compare(date, min) < 0) return min;
  if (Temporal.PlainDate.compare(date, max) > 0) return max;
  return date;
}

/** The Monday of the week a date falls in. */
export function getWeekStart(date: Temporal.PlainDate): Temporal.PlainDate {
  return date.subtract({ days: date.dayOfWeek - 1 });
}
