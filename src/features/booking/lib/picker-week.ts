import { Temporal } from 'temporal-polyfill';
import { clampDate, getWeekStart } from '@/shared/lib/calendar-month';
import type { SlotPickerParams } from './slot-picker-params';

/** A time in the slot picker; taken times are shown but can't be chosen. */
export type SlotPickerTime = { start: string; end: string; isTaken: boolean };

/** One day of the week strip, in the doctor's time zone. */
export type SlotPickerDay = { date: string; slots: SlotPickerTime[] };

/** The local date of a slot start, or null when it isn't a valid instant. */
export function getSlotDate(slot: string | null, timeZone: string): string | null {
  if (slot === null) return null;
  try {
    return Temporal.Instant.from(slot).toZonedDateTimeISO(timeZone).toPlainDate().toString();
  } catch {
    return null;
  }
}

/**
 * The week to show: the one in the URL, else the week of the chosen time or day, else the
 * doctor's next free day, else this week. Always between this week and the booking horizon.
 */
export function resolvePickerWeek({
  params,
  timeZone,
  today,
  lastDay,
  nextFreeDate,
}: {
  params: SlotPickerParams;
  timeZone: string;
  today: string;
  lastDay: string;
  nextFreeDate: string | null;
}): { weekStart: string; canGoBack: boolean; canGoForward: boolean } {
  const first = Temporal.PlainDate.from(today);
  const last = Temporal.PlainDate.from(lastDay);
  const wanted =
    params.week ?? getSlotDate(params.slot, timeZone) ?? params.date ?? nextFreeDate ?? today;
  const weekStart = getWeekStart(clampDate(Temporal.PlainDate.from(wanted), first, last));
  return {
    weekStart: weekStart.toString(),
    canGoBack: Temporal.PlainDate.compare(weekStart, getWeekStart(first)) > 0,
    canGoForward: Temporal.PlainDate.compare(weekStart.add({ days: 7 }), last) <= 0,
  };
}

function hasFreeTime(day: SlotPickerDay): boolean {
  return day.slots.some((slot) => !slot.isTaken);
}

/** The day to open on: the chosen one if it has free times, else the first day that does. */
export function getInitialDay(
  days: readonly SlotPickerDay[],
  preferred: ReadonlyArray<string | null>,
): string | null {
  for (const date of preferred) {
    const day = days.find((candidate) => candidate.date === date);
    if (day && hasFreeTime(day)) return day.date;
  }
  return days.find(hasFreeTime)?.date ?? null;
}
