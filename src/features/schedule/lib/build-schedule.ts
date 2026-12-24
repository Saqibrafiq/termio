import { Temporal } from 'temporal-polyfill';
import type { InstantRange } from '@/shared/db/instant-range';
import { formatTime } from '@/shared/lib/format-date-time';
import type { WeeklyRule } from '@/shared/lib/generate-slots';
import type {
  MinuteRange,
  ScheduleAppointment,
  ScheduleBlock,
  ScheduleDay,
  ScheduleEntry,
} from './schedule-types';

const MINUTES_PER_DAY = 24 * 60;
/** Shown when there are no opening hours or appointments to size the grid by. */
const DEFAULT_GRID: MinuteRange = { startMinute: 8 * 60, endMinute: 18 * 60 };

export type ScheduleInput = {
  /** ISO dates, in order, in the doctor's time zone. */
  dates: string[];
  timeZone: string;
  rules: readonly WeeklyRule[];
  timeOff: readonly InstantRange[];
  appointments: readonly ScheduleAppointment[];
  /** Every slot the opening hours fit, ignoring bookings (sizes the "booked" bars). */
  capacity: readonly InstantRange[];
  /** Slots still free and bookable. */
  free: readonly InstantRange[];
  now: Temporal.Instant;
};

export type Schedule = {
  days: ScheduleDay[];
  /** Hours the day grid shows, whole hours that fit every day's hours and appointments. */
  grid: MinuteRange;
};

/** `"08:00:00"` or `"08:00"` → 480. */
function parseLocalTime(time: string): number {
  const parsed = Temporal.PlainTime.from(time);
  return parsed.hour * 60 + parsed.minute;
}

/** 750 → "12:30". */
export function formatMinute(minute: number): string {
  const hours = Math.floor(minute / 60);
  return `${String(hours).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

function getLocalDate(instant: Temporal.Instant, timeZone: string): string {
  return instant.toZonedDateTimeISO(timeZone).toPlainDate().toString();
}

function getLocalMinute(instant: Temporal.Instant, timeZone: string): number {
  const zoned = instant.toZonedDateTimeISO(timeZone);
  return zoned.hour * 60 + zoned.minute;
}

function isRuleInForce(rule: WeeklyRule, date: Temporal.PlainDate): boolean {
  return (
    rule.weekday === date.dayOfWeek &&
    Temporal.PlainDate.compare(Temporal.PlainDate.from(rule.validFrom), date) <= 0 &&
    (rule.validUntil === null ||
      Temporal.PlainDate.compare(Temporal.PlainDate.from(rule.validUntil), date) >= 0)
  );
}

function getOpenRanges(rules: readonly WeeklyRule[], date: Temporal.PlainDate): MinuteRange[] {
  return rules
    .filter((rule) => isRuleInForce(rule, date))
    .map((rule) => ({
      startMinute: parseLocalTime(rule.startLocal),
      endMinute: parseLocalTime(rule.endLocal),
    }))
    .toSorted((first, second) => first.startMinute - second.startMinute);
}

/** The part of each time-off period that falls on a date, as minutes since midnight. */
function getTimeOffRanges(
  timeOff: readonly InstantRange[],
  date: Temporal.PlainDate,
  timeZone: string,
): MinuteRange[] {
  const dayStart = date.toZonedDateTime({ timeZone }).toInstant();
  const dayEnd = date.add({ days: 1 }).toZonedDateTime({ timeZone }).toInstant();
  return timeOff
    .filter(
      (period) =>
        Temporal.Instant.compare(period.start, dayEnd) < 0 &&
        Temporal.Instant.compare(dayStart, period.end) < 0,
    )
    .map((period) => ({
      startMinute:
        Temporal.Instant.compare(period.start, dayStart) <= 0
          ? 0
          : getLocalMinute(period.start, timeZone),
      endMinute:
        Temporal.Instant.compare(period.end, dayEnd) >= 0
          ? MINUTES_PER_DAY
          : getLocalMinute(period.end, timeZone),
    }));
}

function getGrid(
  days: ReadonlyArray<{ openRanges: MinuteRange[]; entries: MinuteRange[] }>,
): MinuteRange {
  const ranges = days.flatMap((day) => [...day.openRanges, ...day.entries]);
  if (ranges.length === 0) return DEFAULT_GRID;
  const start = Math.min(...ranges.map((range) => range.startMinute));
  const end = Math.max(...ranges.map((range) => range.endMinute));
  return {
    startMinute: Math.floor(start / 60) * 60,
    endMinute: Math.min(MINUTES_PER_DAY, Math.ceil(end / 60) * 60),
  };
}

/** Closed before and after the opening hours, breaks between them, time off on top. */
function getBlocks(
  openRanges: MinuteRange[],
  timeOff: MinuteRange[],
  grid: MinuteRange,
): ScheduleBlock[] {
  const blocks: ScheduleBlock[] = [];
  const first = openRanges[0];
  const last = openRanges.at(-1);
  if (!first || !last) {
    blocks.push({ kind: 'closed', ...grid });
  } else {
    if (first.startMinute > grid.startMinute) {
      blocks.push({ kind: 'closed', startMinute: grid.startMinute, endMinute: first.startMinute });
    }
    for (let index = 1; index < openRanges.length; index += 1) {
      const previous = openRanges[index - 1];
      const current = openRanges[index];
      if (previous && current && current.startMinute > previous.endMinute) {
        blocks.push({
          kind: 'break',
          startMinute: previous.endMinute,
          endMinute: current.startMinute,
        });
      }
    }
    if (last.endMinute < grid.endMinute) {
      blocks.push({ kind: 'closed', startMinute: last.endMinute, endMinute: grid.endMinute });
    }
  }
  for (const range of timeOff) {
    const startMinute = Math.max(range.startMinute, grid.startMinute);
    const endMinute = Math.min(range.endMinute, grid.endMinute);
    if (endMinute > startMinute) blocks.push({ kind: 'time-off', startMinute, endMinute });
  }
  return blocks;
}

function isCoveredBy(ranges: MinuteRange[], covers: MinuteRange[]): boolean {
  return (
    ranges.length > 0 &&
    ranges.every((range) =>
      covers.some(
        (cover) => cover.startMinute <= range.startMinute && cover.endMinute >= range.endMinute,
      ),
    )
  );
}

function isNotCancelled(appointment: ScheduleAppointment): boolean {
  return appointment.status !== 'cancelled';
}

/**
 * Lays out the doctor's calendar for some days: opening hours, breaks, time off and
 * appointments as minutes since local midnight, with each appointment's state. "Next" is the
 * first appointment today that hasn't ended. Pure: the clock comes in as `now`.
 */
export function buildSchedule(input: ScheduleInput): Schedule {
  const { timeZone, now } = input;
  const today = getLocalDate(now, timeZone);
  const nextId = input.appointments
    .filter((appointment) => appointment.status === 'booked')
    .map((appointment) => ({
      ...appointment,
      startInstant: Temporal.Instant.from(appointment.start),
    }))
    .filter(
      (appointment) =>
        getLocalDate(appointment.startInstant, timeZone) === today &&
        Temporal.Instant.compare(Temporal.Instant.from(appointment.end), now) > 0,
    )
    .toSorted((first, second) =>
      Temporal.Instant.compare(first.startInstant, second.startInstant),
    )[0]?.id;

  const drafts = input.dates.map((isoDate) => {
    const date = Temporal.PlainDate.from(isoDate);
    const onThisDay = input.appointments.filter(
      (appointment) => getLocalDate(Temporal.Instant.from(appointment.start), timeZone) === isoDate,
    );
    const entries: ScheduleEntry[] = onThisDay
      .filter(isNotCancelled)
      .map((appointment) => {
        const start = Temporal.Instant.from(appointment.start);
        const end = Temporal.Instant.from(appointment.end);
        const isDone =
          appointment.status === 'completed' || Temporal.Instant.compare(end, now) <= 0;
        return {
          ...appointment,
          startMinute: getLocalMinute(start, timeZone),
          endMinute: getLocalMinute(end, timeZone) || MINUTES_PER_DAY,
          time: formatTime(start, timeZone),
          state: isDone ? 'done' : appointment.id === nextId ? 'next' : 'upcoming',
        } satisfies ScheduleEntry;
      })
      .toSorted((first, second) => first.startMinute - second.startMinute);
    const isOn = (slot: InstantRange) => getLocalDate(slot.start, timeZone) === isoDate;
    return {
      date: isoDate,
      openRanges: getOpenRanges(input.rules, date),
      timeOffRanges: getTimeOffRanges(input.timeOff, date, timeZone),
      entries,
      cancelledCount: onThisDay.length - entries.length,
      capacity: input.capacity.filter(isOn).length,
      freeTimes: input.free.filter(isOn).map((slot) => formatTime(slot.start, timeZone)),
    };
  });

  const grid = getGrid(drafts);
  const days = drafts.map(({ timeOffRanges, ...day }) => ({
    ...day,
    isAway: isCoveredBy(day.openRanges, timeOffRanges),
    blocks: getBlocks(day.openRanges, timeOffRanges, grid),
    bookedCount: day.entries.length,
  }));
  return { days, grid };
}
