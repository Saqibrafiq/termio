import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';
import { BOOKING_HORIZON_DAYS, SLOT_LENGTH_OPTIONS_MINUTES } from '@/shared/config/policies';
import { formatShortDate } from '@/shared/lib/format-date-time';
import { generateSlots, type WeeklyRule } from '@/shared/lib/generate-slots';

/** Opening hours on one day, in the doctor's wall-clock time ("08:00"). */
export type HoursRange = { start: string; end: string };

/** One weekday in the editor. Closed days keep their ranges so turning them on restores them. */
export type DayHours = { weekday: number; isOpen: boolean; ranges: HoursRange[] };

/** Saved time off, as local dates (both inclusive). */
export type TimeOffEntry = { id: string; from: string; to: string; reason: string | null };

/** Time off added in the editor and not saved yet. */
export type NewTimeOff = { from: string; to: string; reason: string };

/** A booked appointment from now on, to warn about time off that covers it. */
export type BookedVisit = { id: string; start: string; end: string; patientName: string };

/** Everything the availability editor starts from. */
export type AvailabilitySettings = {
  timeZone: string;
  slotMinutes: number;
  days: DayHours[];
  timeOff: TimeOffEntry[];
  booked: BookedVisit[];
  /** Today in the doctor's time zone. */
  today: string;
};

export const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const MAX_RANGES_PER_DAY = 4;
export const TIME_OFF_REASON_MAX_LENGTH = 80;
const EARLIEST_TIME = 6 * 60;
const LATEST_TIME = 22 * 60;
const TIME_STEP_MINUTES = 15;

function toMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function toTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Times offered in the hour selects: 06:00 to 22:00 in quarter hours, plus any saved oddity. */
export function getTimeOptions(current?: string): string[] {
  const options: string[] = [];
  for (let minute = EARLIEST_TIME; minute <= LATEST_TIME; minute += TIME_STEP_MINUTES) {
    options.push(toTime(minute));
  }
  if (current && !options.includes(current)) return [...options, current].toSorted();
  return options;
}

/** "08:00:00" from the database → "08:00". */
export function toShortTime(time: string): string {
  return time.slice(0, 5);
}

/** The week as the editor shows it, Monday first, from the rules in force today. */
export function toDayHours(
  rules: readonly Pick<WeeklyRule, 'weekday' | 'startLocal' | 'endLocal'>[],
) {
  return WEEKDAY_NAMES.map((_, index): DayHours => {
    const weekday = index + 1;
    const ranges = rules
      .filter((rule) => rule.weekday === weekday)
      .map((rule) => ({ start: toShortTime(rule.startLocal), end: toShortTime(rule.endLocal) }))
      .toSorted((first, second) => first.start.localeCompare(second.start));
    return { weekday, isOpen: ranges.length > 0, ranges };
  });
}

/** The time a new range starts at: an hour after the day's last range, or 08:00. */
export function suggestNextRange(ranges: readonly HoursRange[]): HoursRange {
  const last = ranges.at(-1);
  if (!last) return { start: '08:00', end: '12:00' };
  const start = Math.min(toMinutes(last.end) + 60, LATEST_TIME - 60);
  return { start: toTime(start), end: toTime(Math.min(start + 4 * 60, LATEST_TIME)) };
}

/** A problem in the weekly hours, pointing at the field to fix. */
export type HoursError = {
  weekday: number;
  /** Null for a problem with the whole day. */
  rangeIndex: number | null;
  field: 'start' | 'end' | null;
  message: string;
};

/** End after start, no overlaps, at least one range on an open day. */
export function findHoursErrors(days: readonly DayHours[]): HoursError[] {
  const errors: HoursError[] = [];
  for (const day of days) {
    if (!day.isOpen) continue;
    const name = WEEKDAY_NAMES[day.weekday - 1] ?? 'This day';
    if (day.ranges.length === 0) {
      errors.push({
        weekday: day.weekday,
        rangeIndex: null,
        field: null,
        message: `${name}: add hours or turn the day off.`,
      });
      continue;
    }
    day.ranges.forEach((range, index) => {
      if (toMinutes(range.end) <= toMinutes(range.start)) {
        errors.push({
          weekday: day.weekday,
          rangeIndex: index,
          field: 'end',
          message: `${name}: the end must be after ${range.start}.`,
        });
        return;
      }
      const overlapping = day.ranges.find(
        (other, otherIndex) =>
          otherIndex < index &&
          toMinutes(other.start) < toMinutes(range.end) &&
          toMinutes(range.start) < toMinutes(other.end),
      );
      if (overlapping) {
        errors.push({
          weekday: day.weekday,
          rangeIndex: index,
          field: 'start',
          message: `${name}: ${range.start}–${range.end} overlaps ${overlapping.start}–${overlapping.end}.`,
        });
      }
    });
  }
  return errors;
}

/** A problem with time off being added, or null when it can be added. */
export function findTimeOffError(timeOff: NewTimeOff, today: string): string | null {
  if (!timeOff.from || !timeOff.to) return 'Choose the first and the last day.';
  if (Temporal.PlainDate.compare(timeOff.from, today) < 0) {
    return 'Time off can start today at the earliest.';
  }
  if (Temporal.PlainDate.compare(timeOff.to, timeOff.from) < 0) {
    return 'The last day must be on or after the first day.';
  }
  return null;
}

const isoDateSchema = z.iso.date();
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a time.');

const dayHoursSchema = z.object({
  weekday: z.number().int().min(1).max(7),
  isOpen: z.boolean(),
  ranges: z.array(z.object({ start: timeSchema, end: timeSchema })).max(MAX_RANGES_PER_DAY),
});

/** What the editor saves. `weeklyHours` is null when the hours did not change. */
export const saveAvailabilitySchema = z.object({
  slotMinutes: z
    .number()
    .int()
    .refine((value) => (SLOT_LENGTH_OPTIONS_MINUTES as readonly number[]).includes(value), {
      message: 'Choose 15, 20 or 30 minutes.',
    }),
  weeklyHours: z
    .array(dayHoursSchema)
    .length(7)
    .refine((days) => new Set(days.map((day) => day.weekday)).size === 7, {
      message: 'Each weekday must appear once.',
    })
    .superRefine((days, context) => {
      for (const error of findHoursErrors(days)) {
        context.addIssue({ code: 'custom', message: error.message });
      }
    })
    .nullable(),
  newTimeOff: z
    .array(
      z.object({
        from: isoDateSchema,
        to: isoDateSchema,
        reason: z.string().trim().max(TIME_OFF_REASON_MAX_LENGTH),
      }),
    )
    .max(10)
    .refine(
      (entries) => entries.every((entry) => Temporal.PlainDate.compare(entry.to, entry.from) >= 0),
      { message: 'The last day of time off must be on or after the first day.' },
    ),
  removedTimeOffIds: z.array(z.uuid()).max(50),
});

export type SaveAvailabilityInput = z.input<typeof saveAvailabilitySchema>;

/** Open ranges as rules valid from a date, for slot generation and for saving. */
export function toWeeklyRules(days: readonly DayHours[], validFrom: string): WeeklyRule[] {
  return days.flatMap((day) =>
    day.isOpen
      ? day.ranges.map((range) => ({
          weekday: day.weekday,
          startLocal: range.start,
          endLocal: range.end,
          validFrom,
          validUntil: null,
        }))
      : [],
  );
}

/** Whole local days as an instant range: first day 00:00 to the day after the last, 00:00. */
export function toTimeOffRange(
  { from, to }: { from: string; to: string },
  timeZone: string,
): { start: Temporal.Instant; end: Temporal.Instant } {
  return {
    start: Temporal.PlainDate.from(from).toZonedDateTime({ timeZone }).toInstant(),
    end: Temporal.PlainDate.from(to).add({ days: 1 }).toZonedDateTime({ timeZone }).toInstant(),
  };
}

/** Bookable slots in the whole booking horizon for a version of the settings. */
function listFreeStarts({
  days,
  slotMinutes,
  timeOff,
  booked,
  timeZone,
  today,
  now,
}: {
  days: readonly DayHours[];
  slotMinutes: number;
  timeOff: readonly { from: string; to: string }[];
  booked: readonly BookedVisit[];
  timeZone: string;
  today: string;
  now: Temporal.Instant;
}): Set<string> {
  const slots = generateSlots({
    rules: toWeeklyRules(days, today),
    timeOff: timeOff.map((entry) => toTimeOffRange(entry, timeZone)),
    booked: booked.map((visit) => ({
      start: Temporal.Instant.from(visit.start),
      end: Temporal.Instant.from(visit.end),
    })),
    doctorTimeZone: timeZone,
    slotMinutes,
    from: now,
    to: now.add({ hours: (BOOKING_HORIZON_DAYS + 1) * 24 }),
    now,
  });
  return new Set(slots.map((slot) => slot.start.toString()));
}

/** The unsaved state of the editor. */
export type AvailabilityDraft = {
  days: DayHours[];
  slotMinutes: number;
  newTimeOff: NewTimeOff[];
  removedTimeOffIds: string[];
};

/** How a draft changes what patients can book, compared with the saved settings. */
export function previewAvailabilityChange({
  settings,
  draft,
  now,
}: {
  settings: AvailabilitySettings;
  draft: AvailabilityDraft;
  now: Temporal.Instant;
}): { removedFreeSlots: number; addedFreeSlots: number } {
  const shared = {
    booked: settings.booked,
    timeZone: settings.timeZone,
    today: settings.today,
    now,
  };
  const before = listFreeStarts({ ...shared, ...settings });
  const after = listFreeStarts({
    ...shared,
    days: draft.days,
    slotMinutes: draft.slotMinutes,
    timeOff: [
      ...settings.timeOff.filter((entry) => !draft.removedTimeOffIds.includes(entry.id)),
      ...draft.newTimeOff,
    ],
  });
  let removedFreeSlots = 0;
  for (const start of before) if (!after.has(start)) removedFreeSlots += 1;
  let addedFreeSlots = 0;
  for (const start of after) if (!before.has(start)) addedFreeSlots += 1;
  return { removedFreeSlots, addedFreeSlots };
}

/** Booked appointments inside some whole local days (they are never cancelled automatically). */
export function findBookedInTimeOff(
  timeOff: { from: string; to: string },
  booked: readonly BookedVisit[],
  timeZone: string,
): BookedVisit[] {
  const range = toTimeOffRange(timeOff, timeZone);
  return booked.filter(
    (visit) =>
      Temporal.Instant.compare(Temporal.Instant.from(visit.start), range.end) < 0 &&
      Temporal.Instant.compare(range.start, Temporal.Instant.from(visit.end)) < 0,
  );
}

function isSameHours(first: DayHours, second: DayHours | undefined): boolean {
  if (!second || first.isOpen !== second.isOpen) return false;
  if (!first.isOpen) return true;
  return (
    first.ranges.length === second.ranges.length &&
    first.ranges.every(
      (range, index) =>
        range.start === second.ranges[index]?.start && range.end === second.ranges[index]?.end,
    )
  );
}

/** True when any day's hours differ from the saved ones. */
export function hasHoursChanged(saved: readonly DayHours[], draft: readonly DayHours[]): boolean {
  return draft.some((day, index) => !isSameHours(day, saved[index]));
}

/** "Thursday hours, new time off", for the unsaved-changes bar. */
export function describeChanges(
  settings: AvailabilitySettings,
  draft: AvailabilityDraft,
): string[] {
  const changes: string[] = [];
  const changedDays = draft.days.filter((day, index) => !isSameHours(day, settings.days[index]));
  if (changedDays.length === 1 && changedDays[0]) {
    changes.push(`${WEEKDAY_NAMES[changedDays[0].weekday - 1]} hours`);
  } else if (changedDays.length > 1) {
    changes.push('weekly hours');
  }
  if (draft.slotMinutes !== settings.slotMinutes) changes.push('appointment length');
  if (draft.newTimeOff.length > 0) changes.push('new time off');
  if (draft.removedTimeOffIds.length > 0) changes.push('time off removed');
  return changes;
}

/** "About 21 bookable slots on a full day": the longest open day, cut into appointments. */
export function countSlotsOnFullDay(days: readonly DayHours[], slotMinutes: number): number {
  const longest = Math.max(
    0,
    ...days
      .filter((day) => day.isOpen)
      .map((day) =>
        day.ranges.reduce(
          (total, range) =>
            total +
            Math.max(0, Math.floor((toMinutes(range.end) - toMinutes(range.start)) / slotMinutes)),
          0,
        ),
      ),
  );
  return longest;
}

/** "08:00–12:00 · 14:00–18:00", or "Unavailable". */
export function summarizeDay(day: DayHours): string {
  if (!day.isOpen || day.ranges.length === 0) return 'Unavailable';
  return day.ranges.map((range) => `${range.start}–${range.end}`).join(' · ');
}

/** "Fri 5 Mar", "Mon 22 – Fri 26 Feb" or "Fri 26 Feb – Tue 2 Mar" for a stretch of time off. */
export function formatTimeOffDates({ from, to }: { from: string; to: string }): string {
  if (from === to) return formatShortDate(from);
  const isSameMonth = from.slice(0, 7) === to.slice(0, 7);
  const start = isSameMonth ? formatShortDate(from).replace(/ \S+$/, '') : formatShortDate(from);
  return `${start} – ${formatShortDate(to)}`;
}
