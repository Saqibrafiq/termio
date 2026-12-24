'use server';

import 'server-only';
import { refresh } from 'next/cache';
import { after } from 'next/server';
import { Temporal } from 'temporal-polyfill';
import { getSessionUser } from '@/shared/auth/session';
import { sendAppointmentEmailInBackground } from '@/shared/email/send-appointment-email';
import type { DoctorCancelInput } from '../lib/doctor-cancel-schema';
import { cancelAppointmentAsDoctor, type DoctorCancelResult } from './cancel-appointment-as-doctor';

/**
 * Cancels an appointment from the doctor's calendar. Returns a typed result; expected failures
 * are never thrown. The patient is emailed after the response, and the calendar is refreshed.
 */
export async function cancelAppointmentAsDoctorAction(
  input: DoctorCancelInput,
): Promise<DoctorCancelResult> {
  const result = await cancelAppointmentAsDoctor({
    input,
    user: await getSessionUser(),
    now: Temporal.Now.instant(),
  });
  if (result.ok) {
    if (result.data.hasChanged) {
      const appointmentId = result.data.id;
      after(() => sendAppointmentEmailInBackground({ appointmentId, kind: 'cancellation' }));
    }
    refresh();
  }
  return result;
}
