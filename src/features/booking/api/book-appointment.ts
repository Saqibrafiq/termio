import 'server-only';
import { and, count, eq, sql } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';
import type { SessionUser } from '@/shared/auth/session-user';
import { hasReachedUpcomingAppointmentLimit, RATE_LIMITS } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import { mapDatabaseError } from '@/shared/db/map-database-error';
import { retryOnDeadlock } from '@/shared/db/retry-on-deadlock';
import { loadSlotsAround, slotTakenFailure, toSlotOption } from '@/shared/db/slots-around';
import { appointments, doctors } from '@/shared/db/schema';
import { actionFailure } from '@/shared/lib/action-result';
import { consumeRateLimit, rateLimitedFailure } from '@/shared/security/rate-limit';
import type { Slot } from '@/shared/lib/generate-slots';
import type { BookAppointmentResult } from '../lib/book-appointment-result';
import { bookAppointmentSchema } from '../lib/book-appointment-schema';

async function countUpcomingAppointments(patientId: string, now: Temporal.Instant) {
  const [row] = await getDatabase()
    .select({ total: count() })
    .from(appointments)
    .where(
      and(
        eq(appointments.patientId, patientId),
        eq(appointments.status, 'booked'),
        sql`lower(${appointments.period}) > ${now.toString()}::timestamptz`,
      ),
    );
  return row?.total ?? 0;
}

function insertAppointment(values: typeof appointments.$inferInsert) {
  return retryOnDeadlock(async () => {
    const [appointment] = await getDatabase()
      .insert(appointments)
      .values(values)
      .returning({ id: appointments.id });
    if (!appointment) throw new Error('Insert returned no appointment');
    return appointment;
  });
}

/**
 * Books a slot for the signed-in patient. The time must be one the doctor offers and still
 * free; the exclusion constraints decide races (ADR 0003), so two patients clicking the same
 * time at once get one booking and one `SLOT_TAKEN`. Session and clock are passed in, so the
 * action stays thin and this stays testable.
 */
export async function bookAppointment({
  input,
  user,
  now,
}: {
  input: unknown;
  user: SessionUser | null;
  now: Temporal.Instant;
}): Promise<BookAppointmentResult> {
  const parsed = bookAppointmentSchema.safeParse(input);
  if (!parsed.success) {
    return actionFailure(
      'VALIDATION',
      'Please check the highlighted fields.',
      z.flattenError(parsed.error).fieldErrors,
    );
  }
  if (!user) return actionFailure('UNAUTHORIZED', 'Please sign in to book an appointment.');
  if (user.role !== 'patient') {
    return actionFailure('FORBIDDEN', 'Only patients can book appointments.');
  }
  const decision = await consumeRateLimit({
    key: `booking:user:${user.id}`,
    limit: RATE_LIMITS.booking,
    now,
  });
  if (!decision.isAllowed) return rateLimitedFailure(decision.retryAfterMinutes);

  const { doctorSlug, slotStart, reason } = parsed.data;
  const database = getDatabase();
  const [doctor] = await database
    .select({ id: doctors.id, timeZone: doctors.timezone })
    .from(doctors)
    .where(eq(doctors.slug, doctorSlug));
  if (!doctor) return actionFailure('NOT_FOUND', 'We could not find this doctor.');

  const start = Temporal.Instant.from(slotStart);
  const { candidates, free } = await loadSlotsAround(doctor, start, now);
  const isAt = (slot: Slot) => slot.start.equals(start);
  const slot = free.find(isAt);
  if (!slot) {
    if (candidates.some(isAt)) return slotTakenFailure(free, start);
    return actionFailure('VALIDATION', 'This time can no longer be booked.', {
      slotStart: ['This time can no longer be booked. Please choose another.'],
    });
  }

  if (hasReachedUpcomingAppointmentLimit(await countUpcomingAppointments(user.id, now))) {
    return actionFailure(
      'APPOINTMENT_LIMIT_REACHED',
      'You already have 3 upcoming appointments. Cancel one to book another.',
    );
  }

  try {
    const appointment = await insertAppointment({
      doctorId: doctor.id,
      patientId: user.id,
      period: slot,
      reason,
    });
    return {
      ok: true,
      data: { id: appointment.id, doctorId: doctor.id, ...toSlotOption(slot) },
    };
  } catch (error) {
    const code = mapDatabaseError(error);
    if (code === 'SLOT_TAKEN') {
      // Someone booked it between our check and the insert: offer times from fresh data.
      return slotTakenFailure((await loadSlotsAround(doctor, start, now)).free, start);
    }
    if (code === 'PATIENT_ALREADY_BOOKED') {
      return actionFailure(
        'PATIENT_ALREADY_BOOKED',
        'You already have an appointment at that time.',
      );
    }
    throw error;
  }
}
