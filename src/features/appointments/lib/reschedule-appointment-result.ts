import type { ActionResult } from '@/shared/lib/action-result';
import type { SlotTakenFailure } from '@/shared/lib/slot-taken';

/** The appointment at its new time; `version` is what an Undo sends back. */
export type RescheduledAppointment = { id: string; start: string; end: string; version: number };

export type RescheduleAppointmentResult = ActionResult<RescheduledAppointment> | SlotTakenFailure;
