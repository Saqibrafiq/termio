import type { ActionFailure, ActionResult } from '@/shared/lib/action-result';

/** A time the patient can pick instead, as ISO instants (results cross to the client). */
export type SlotOption = { start: string; end: string };

export type BookedAppointment = {
  id: string;
  doctorId: string;
  start: string;
  end: string;
};

/** `SLOT_TAKEN` comes with the closest free times, so the patient can pick one in one click. */
export type SlotTakenFailure = ActionFailure & { code: 'SLOT_TAKEN'; alternatives: SlotOption[] };

export type BookAppointmentResult = ActionResult<BookedAppointment> | SlotTakenFailure;

export function isSlotTaken(result: BookAppointmentResult | null): result is SlotTakenFailure {
  return result !== null && !result.ok && result.code === 'SLOT_TAKEN' && 'alternatives' in result;
}
