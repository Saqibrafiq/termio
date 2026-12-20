import type { ActionResult } from '@/shared/lib/action-result';
import type { SlotTakenFailure } from '@/shared/lib/slot-taken';

/**
 * The appointment at its new time; `version` is what an Undo sends back. `previousStart` is
 * where it was (equal to `start` when nothing moved), for the "rescheduled" email.
 */
export type RescheduledAppointment = {
  id: string;
  start: string;
  end: string;
  version: number;
  previousStart: string;
};

export type RescheduleAppointmentResult = ActionResult<RescheduledAppointment> | SlotTakenFailure;
