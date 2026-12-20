import type { ActionResult } from '@/shared/lib/action-result';
import type { SlotTakenFailure } from '@/shared/lib/slot-taken';

export { isSlotTaken, type SlotOption, type SlotTakenFailure } from '@/shared/lib/slot-taken';

export type BookedAppointment = {
  id: string;
  doctorId: string;
  start: string;
  end: string;
};

export type BookAppointmentResult = ActionResult<BookedAppointment> | SlotTakenFailure;
