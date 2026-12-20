import { Temporal } from 'temporal-polyfill';
import type { Slot } from '@/shared/lib/generate-slots';

/** One time in the slot picker; taken times are shown but can't be chosen. */
export type SlotChoice = { start: string; end: string; isTaken: boolean };

/** One day of the week strip with its times, in the doctor's time zone. */
export type DaySlots = { date: string; slots: SlotChoice[] };

/** Monday 00:00 to the next Monday 00:00 in the doctor's time zone, as instants. */
export function getWeekRange(
  weekStart: Temporal.PlainDate,
  timeZone: string,
): { from: Temporal.Instant; to: Temporal.Instant } {
  return {
    from: weekStart.toZonedDateTime({ timeZone }).toInstant(),
    to: weekStart.add({ days: 7 }).toZonedDateTime({ timeZone }).toInstant(),
  };
}

/**
 * Sorts a week's slots into its seven days. `candidates` are every slot the opening hours
 * allow (ignoring bookings); those missing from `free` are taken.
 */
export function groupWeekSlots({
  weekStart,
  timeZone,
  candidates,
  free,
}: {
  weekStart: Temporal.PlainDate;
  timeZone: string;
  candidates: readonly Slot[];
  free: readonly Slot[];
}): DaySlots[] {
  const freeStarts = new Set(free.map((slot) => slot.start.epochMilliseconds));
  const days: DaySlots[] = Array.from({ length: 7 }, (_, offset) => ({
    date: weekStart.add({ days: offset }).toString(),
    slots: [],
  }));
  for (const slot of candidates) {
    const date = slot.start.toZonedDateTimeISO(timeZone).toPlainDate();
    const day = days[date.since(weekStart).days];
    day?.slots.push({
      start: slot.start.toString(),
      end: slot.end.toString(),
      isTaken: !freeStarts.has(slot.start.epochMilliseconds),
    });
  }
  return days;
}
