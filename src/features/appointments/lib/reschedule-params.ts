import { createLoader, parseAsString, type inferParserType } from 'nuqs/server';
import { slotPickerParsers } from '@/shared/lib/slot-picker-params';
import type { SlotPickerDay } from '@/shared/lib/picker-week';

/**
 * The reschedule sheet lives in the URL: `?reschedule=<appointment id>` opens it, and the slot
 * picker inside uses `week`, `date` and `slot` as on the doctor profile.
 */
export const rescheduleParsers = {
  reschedule: parseAsString,
  ...slotPickerParsers,
};

export const loadRescheduleParams = createLoader(rescheduleParsers);

export type RescheduleParams = inferParserType<typeof rescheduleParsers>;

/** The week of free times the sheet shows, loaded on the server for the URL's appointment. */
export type RescheduleWeek = {
  appointmentId: string;
  weekStart: string;
  days: SlotPickerDay[];
  canGoBack: boolean;
  canGoForward: boolean;
  status: 'ready' | 'error';
};
