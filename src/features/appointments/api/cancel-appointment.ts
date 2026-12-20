import 'server-only';
import { and, eq, sql } from 'drizzle-orm';
import type { Temporal } from 'temporal-polyfill';
import { z } from 'zod';
import type { SessionUser } from '@/shared/auth/session-user';
import { canPatientChangeAppointment, CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import { appointments } from '@/shared/db/schema';
import { actionFailure, type ActionResult } from '@/shared/lib/action-result';
import { cancelAppointmentSchema } from '../lib/cancel-appointment-schema';

/** `hasChanged` is false when it was already cancelled (so no second email goes out). */
export type CancelAppointmentResult = ActionResult<{ id: string; hasChanged: boolean }>;

const WINDOW_CLOSED_MESSAGE = `Less than ${CANCELLATION_WINDOW_HOURS} hours left. Please call the practice.`;

/**
 * Cancels one of the signed-in patient's upcoming appointments, which frees the time for
 * others at once (the overlap constraints only count booked rows). Patients can cancel until
 * 24 hours before the start. The update re-checks owner, status and window in one statement,
 * so a cancel racing a reschedule or the clock can't slip through. Cancelling twice is fine.
 */
export async function cancelAppointment({
  input,
  user,
  now,
}: {
  input: unknown;
  user: SessionUser | null;
  now: Temporal.Instant;
}): Promise<CancelAppointmentResult> {
  const parsed = cancelAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return actionFailure(
      'VALIDATION',
      'This appointment could not be found.',
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  if (!user) return actionFailure('UNAUTHORIZED', 'Please sign in to manage your appointments.');
  if (user.role !== 'patient') {
    return actionFailure('FORBIDDEN', 'Only patients can cancel here.');
  }

  const { appointmentId } = parsed.data;
  const database = getDatabase();
  const isOwn = and(eq(appointments.id, appointmentId), eq(appointments.patientId, user.id));
  const latestStart = now.add({ hours: CANCELLATION_WINDOW_HOURS }).toString();
  const [cancelled] = await database
    .update(appointments)
    .set({
      status: 'cancelled',
      cancelledBy: 'patient',
      cancelledAt: new Date(now.epochMilliseconds),
      version: sql`${appointments.version} + 1`,
    })
    .where(
      and(
        isOwn,
        eq(appointments.status, 'booked'),
        sql`lower(${appointments.period}) >= ${latestStart}::timestamptz`,
      ),
    )
    .returning({ id: appointments.id });
  if (cancelled) return { ok: true, data: { id: cancelled.id, hasChanged: true } };

  // Nothing changed: explain why.
  const [current] = await database
    .select({ status: appointments.status, period: appointments.period })
    .from(appointments)
    .where(isOwn);
  if (!current) return actionFailure('NOT_FOUND', 'This appointment could not be found.');
  if (current.status === 'cancelled') {
    return { ok: true, data: { id: appointmentId, hasChanged: false } };
  }
  if (current.status === 'booked' && !canPatientChangeAppointment(current.period.start, now)) {
    return actionFailure('CANCELLATION_WINDOW_CLOSED', WINDOW_CLOSED_MESSAGE);
  }
  return actionFailure(
    'CANCELLATION_WINDOW_CLOSED',
    'This appointment can no longer be cancelled.',
  );
}
