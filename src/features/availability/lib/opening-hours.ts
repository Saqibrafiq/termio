import { Temporal } from 'temporal-polyfill';
import type { WeeklyRule } from '@/shared/lib/generate-slots';

/** One line of the opening hours card; no ranges means closed. */
export type OpeningHoursRow = { label: string; weekdays: number[]; ranges: string[] };

const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

function getWeekdayName(weekday: number): string {
  return WEEKDAY_NAMES[weekday - 1] ?? '';
}

/** `08:00:00` → `08:00`. */
function toHourMinute(time: string): string {
  return time.slice(0, 5);
}

/** The rules in force on a date (inside their valid-from / valid-until range). */
export function getRulesInForce(rules: readonly WeeklyRule[], date: Temporal.PlainDate) {
  return rules.filter(
    (rule) =>
      Temporal.PlainDate.compare(Temporal.PlainDate.from(rule.validFrom), date) <= 0 &&
      (rule.validUntil === null ||
        Temporal.PlainDate.compare(Temporal.PlainDate.from(rule.validUntil), date) >= 0),
  );
}

/**
 * Monday to Sunday with their hours ("08:00–12:00"), as in the design. Consecutive closed days
 * share a line ("Sat – Sun").
 */
export function summarizeOpeningHours(rules: readonly WeeklyRule[]): OpeningHoursRow[] {
  const rows: OpeningHoursRow[] = [];
  for (let weekday = 1; weekday <= 7; weekday += 1) {
    const ranges = rules
      .filter((rule) => rule.weekday === weekday)
      .toSorted((first, second) => first.startLocal.localeCompare(second.startLocal))
      .map((rule) => `${toHourMinute(rule.startLocal)}–${toHourMinute(rule.endLocal)}`);
    const previous = rows.at(-1);
    if (ranges.length === 0 && previous && previous.ranges.length === 0) {
      previous.weekdays.push(weekday);
      continue;
    }
    rows.push({ label: '', weekdays: [weekday], ranges });
  }
  for (const row of rows) {
    const first = row.weekdays[0] ?? 1;
    const last = row.weekdays.at(-1) ?? first;
    row.label =
      first === last
        ? getWeekdayName(first)
        : `${getWeekdayName(first).slice(0, 3)} – ${getWeekdayName(last).slice(0, 3)}`;
  }
  return rows;
}

/** Whether a wall-clock moment falls inside one of the rules. */
export function isOpenAt(rules: readonly WeeklyRule[], moment: Temporal.ZonedDateTime): boolean {
  const time = moment.toPlainTime();
  return rules.some(
    (rule) =>
      rule.weekday === moment.dayOfWeek &&
      Temporal.PlainTime.compare(time, Temporal.PlainTime.from(rule.startLocal)) >= 0 &&
      Temporal.PlainTime.compare(time, Temporal.PlainTime.from(rule.endLocal)) < 0,
  );
}
