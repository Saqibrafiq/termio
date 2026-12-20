'use server';

import 'server-only';
import { refresh } from 'next/cache';
import { Temporal } from 'temporal-polyfill';
import { getSessionUser } from '@/shared/auth/session';
import { cancelAppointment, type CancelAppointmentResult } from './cancel-appointment';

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
