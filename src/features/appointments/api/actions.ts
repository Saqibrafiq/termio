'use server';

import 'server-only';
import { refresh } from 'next/cache';
import { Temporal } from 'temporal-polyfill';
import { getSessionUser } from '@/shared/auth/session';
import type { RescheduleAppointmentResult } from '../lib/reschedule-appointment-result';
import { cancelAppointment, type CancelAppointmentResult } from './cancel-appointment';
import { rescheduleAppointment } from './reschedule-appointment';

/**
 * Cancels one of the patient's appointments from the list. Returns a typed result; expected
 * failures are never thrown. On success the list is refreshed in the same round trip, so the
 * optimistic removal hands over to fresh data without a flash.
 */
export async function cancelAppointmentAction(
  appointmentId: string,
): Promise<CancelAppointmentResult> {
  const result = await cancelAppointment({
    input: { appointmentId },
    user: await getSessionUser(),
    now: Temporal.Now.instant(),
  });
  if (result.ok) refresh();
  return result;
}

/**
 * Moves an appointment to another free time with the same doctor (the reschedule sheet, and
 * Undo after a move). Returns a typed result; expected failures are never thrown. The list is
 * refreshed after a move, and after a change made meanwhile so the patient sees the latest.
 */
export async function rescheduleAppointmentAction(input: {
  appointmentId: string;
  slotStart: string;
  version: number;
}): Promise<RescheduleAppointmentResult> {
  const result = await rescheduleAppointment({
    input,
    user: await getSessionUser(),
    now: Temporal.Now.instant(),
  });
  if (result.ok || result.code === 'APPOINTMENT_CHANGED' || result.code === 'SLOT_TAKEN') refresh();
  return result;
}
