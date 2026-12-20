import 'server-only';
import { Temporal } from 'temporal-polyfill';
import { actionFailure } from '@/shared/lib/action-result';
import { generateSlots, type Slot } from '@/shared/lib/generate-slots';
import type { SlotOption, SlotTakenFailure } from '@/shared/lib/slot-taken';
import { loadAvailability } from './load-availability';

/** How many alternatives a `SLOT_TAKEN` result offers. */
const ALTERNATIVE_COUNT = 3;
/** How far ahead to look for alternatives. */
const ALTERNATIVE_SEARCH_DAYS = 14;

export function toSlotOption({ start, end }: Slot): SlotOption {
  return { start: start.toString(), end: end.toString() };
}

/**
 * One doctor's bookable times from the start of the day of `start`, for two weeks: every
 * time the rules offer (`candidates`) and those still free (`free`). Used to check a chosen
 * time and to find alternatives when it is taken.
 */
export async function loadSlotsAround(
  doctor: { id: string; timeZone: string },
  start: Temporal.Instant,
  now: Temporal.Instant,
): Promise<{ candidates: Slot[]; free: Slot[] }> {
  const from = start
    .toZonedDateTimeISO(doctor.timeZone)
    .toPlainDate()
    .toZonedDateTime({ timeZone: doctor.timeZone })
    .toInstant();
  const to = from.add({ hours: 24 * ALTERNATIVE_SEARCH_DAYS });
  const availability = (await loadAvailability([doctor.id], from, to)).get(doctor.id);
  if (!availability) return { candidates: [], free: [] };
  const input = { ...availability, doctorTimeZone: availability.timeZone, from, to, now };
  return { candidates: generateSlots({ ...input, booked: [] }), free: generateSlots(input) };
}

/** "That time was just booked by someone else", with the next free times after it. */
export function slotTakenFailure(free: readonly Slot[], start: Temporal.Instant): SlotTakenFailure {
  return {
    ...actionFailure('SLOT_TAKEN', 'That time was just booked by someone else.'),
    code: 'SLOT_TAKEN',
    alternatives: free
      .filter((slot) => Temporal.Instant.compare(slot.start, start) > 0)
      .slice(0, ALTERNATIVE_COUNT)
      .map(toSlotOption),
  };
}
