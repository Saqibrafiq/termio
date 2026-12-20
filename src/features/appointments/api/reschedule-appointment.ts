import 'server-only';
import { and, eq, sql } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';
import type { SessionUser } from '@/shared/auth/session-user';
import { canPatientChangeAppointment, CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import { mapDatabaseError } from '@/shared/db/map-database-error';
import { retryOnDeadlock } from '@/shared/db/retry-on-deadlock';
import { appointments, doctors } from '@/shared/db/schema';
import { loadSlotsAround, slotTakenFailure, toSlotOption } from '@/shared/db/slots-around';
import { actionFailure } from '@/shared/lib/action-result';
import type { Slot } from '@/shared/lib/generate-slots';
import type { RescheduleAppointmentResult } from '../lib/reschedule-appointment-result';
import { rescheduleAppointmentSchema } from '../lib/reschedule-appointment-schema';

const WINDOW_CLOSED_MESSAGE = `Less than ${CANCELLATION_WINDOW_HOURS} hours left. Please call the practice.`;
const CHANGED_MESSAGE =
  'This appointment changed in the meantime. We’ve loaded the latest version, please check it.';

/**
 * Moves one of the signed-in patient's upcoming appointments to another free time with the
 * same doctor. The same rules as booking apply to the new time, and the current one must still
 * be more than 24 hours away. `version` guards against changes made meanwhile (in another tab,
 * or by the practice): the update only succeeds on the version the patient saw. Races for the
 * new time are decided by the exclusion constraints, as for booking.
 */
export async function rescheduleAppointment({
  input,
  user,
  now,
}: {
  input: unknown;
  user: SessionUser | null;
  now: Temporal.Instant;
}): Promise<RescheduleAppointmentResult> {
  const parsed = rescheduleAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return actionFailure(
      'VALIDATION',
      'Please choose a new time.',
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  if (!user) return actionFailure('UNAUTHORIZED', 'Please sign in to manage your appointments.');
  if (user.role !== 'patient') {
    return actionFailure('FORBIDDEN', 'Only patients can reschedule here.');
  }

  const { appointmentId, slotStart, version } = parsed.data;
  const database = getDatabase();
  const isOwn = and(eq(appointments.id, appointmentId), eq(appointments.patientId, user.id));
  const [current] = await database
    .select({
      status: appointments.status,
      period: appointments.period,
      version: appointments.version,
      doctorId: doctors.id,
      timeZone: doctors.timezone,
    })
    .from(appointments)
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .where(isOwn);
  if (!current) return actionFailure('NOT_FOUND', 'This appointment could not be found.');
  if (current.status !== 'booked' || current.version !== version) {
    return actionFailure('APPOINTMENT_CHANGED', CHANGED_MESSAGE);
  }
  if (!canPatientChangeAppointment(current.period.start, now)) {
    return actionFailure('CANCELLATION_WINDOW_CLOSED', WINDOW_CLOSED_MESSAGE);
  }

  const start = Temporal.Instant.from(slotStart);
  if (start.equals(current.period.start)) {
    return {
      ok: true,
      data: {
        id: appointmentId,
        ...toSlotOption(current.period),
        version: current.version,
        previousStart: current.period.start.toString(),
      },
    };
  }
  const doctor = { id: current.doctorId, timeZone: current.timeZone };
  const { candidates, free } = await loadSlotsAround(doctor, start, now);
  const isAt = (slot: Slot) => slot.start.equals(start);
  const slot = free.find(isAt);
  if (!slot) {
    if (candidates.some(isAt)) return slotTakenFailure(free, start);
    return actionFailure('VALIDATION', 'This time can no longer be booked.', {
      slotStart: ['This time can no longer be booked. Please choose another.'],
    });
  }

  const latestCurrentStart = now.add({ hours: CANCELLATION_WINDOW_HOURS }).toString();
  try {
    const [moved] = await retryOnDeadlock(() =>
      database
        .update(appointments)
        // A new time gets its own reminder.
        .set({ period: slot, version: sql`${appointments.version} + 1`, reminderSentAt: null })
        .where(
          and(
            isOwn,
            eq(appointments.status, 'booked'),
            eq(appointments.version, version),
            sql`lower(${appointments.period}) >= ${latestCurrentStart}::timestamptz`,
          ),
        )
        .returning({ version: appointments.version }),
    );
    // Changed between the read and the update (another tab, the practice, or the clock).
    if (!moved) return actionFailure('APPOINTMENT_CHANGED', CHANGED_MESSAGE);
    return {
      ok: true,
      data: {
        id: appointmentId,
        ...toSlotOption(slot),
        version: moved.version,
        previousStart: current.period.start.toString(),
      },
    };
  } catch (error) {
    const code = mapDatabaseError(error);
    if (code === 'SLOT_TAKEN') {
      return slotTakenFailure((await loadSlotsAround(doctor, start, now)).free, start);
    }
    if (code === 'PATIENT_ALREADY_BOOKED') {
      return actionFailure(
        'PATIENT_ALREADY_BOOKED',
        'You already have another appointment at that time.',
      );
    }
    throw error;
  }
}
