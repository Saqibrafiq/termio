import 'server-only';
import { and, eq, sql } from 'drizzle-orm';
import type { Temporal } from 'temporal-polyfill';
import { z } from 'zod';
import type { SessionUser } from '@/shared/auth/session-user';
import { getDatabase } from '@/shared/db/client';
import { appointments } from '@/shared/db/schema';
import { actionFailure, type ActionResult } from '@/shared/lib/action-result';
import { doctorCancelSchema, getPatientCancelReason } from '../lib/doctor-cancel-schema';
import { getDoctorForUser } from './queries';

/** `hasChanged` is false when it was already cancelled (so no second email goes out). */
export type DoctorCancelResult = ActionResult<{ id: string; hasChanged: boolean }>;

/**
 * Cancels one of the signed-in doctor's appointments, with a reason the patient will read.
 * Doctors can cancel any time before the start (no 24-hour window). The update re-checks the
 * doctor, the status and the start in one statement, so it can't race a patient's change.
 */
export async function cancelAppointmentAsDoctor({
  input,
  user,
  now,
}: {
  input: unknown;
  user: SessionUser | null;
  now: Temporal.Instant;
}): Promise<DoctorCancelResult> {
  const parsed = doctorCancelSchema.safeParse(input);
  if (!parsed.success) {
    return actionFailure(
      'VALIDATION',
      'Please check the highlighted fields.',
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  if (!user) return actionFailure('UNAUTHORIZED', 'Please sign in to manage your schedule.');
  if (user.role !== 'doctor') {
    return actionFailure('FORBIDDEN', 'Only the practice can cancel here.');
  }
  const doctor = await getDoctorForUser(user.id);
  if (!doctor) return actionFailure('FORBIDDEN', 'This account has no doctor profile.');

  const { appointmentId, reason, message } = parsed.data;
  const database = getDatabase();
  const isOwn = and(eq(appointments.id, appointmentId), eq(appointments.doctorId, doctor.id));
  const [cancelled] = await database
    .update(appointments)
    .set({
      status: 'cancelled',
      cancelledBy: 'doctor',
      cancelReason: getPatientCancelReason({ reason, message }),
      cancelledAt: new Date(now.epochMilliseconds),
      version: sql`${appointments.version} + 1`,
    })
    .where(
      and(
        isOwn,
        eq(appointments.status, 'booked'),
        sql`lower(${appointments.period}) > ${now.toString()}::timestamptz`,
      ),
    )
    .returning({ id: appointments.id });
  if (cancelled) return { ok: true, data: { id: cancelled.id, hasChanged: true } };

  // Nothing changed: explain why.
  const [current] = await database
    .select({ status: appointments.status })
    .from(appointments)
    .where(isOwn);
  if (!current) return actionFailure('NOT_FOUND', 'This appointment could not be found.');
  if (current.status === 'cancelled') {
    return { ok: true, data: { id: appointmentId, hasChanged: false } };
  }
  return actionFailure(
    'CANCELLATION_WINDOW_CLOSED',
    'This appointment has already started, so it can no longer be cancelled.',
  );
}
