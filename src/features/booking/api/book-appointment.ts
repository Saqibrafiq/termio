import 'server-only';
import { and, count, eq, sql } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';
import type { SessionUser } from '@/shared/auth/session-user';
import { hasReachedUpcomingAppointmentLimit } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import { loadAvailability } from '@/shared/db/load-availability';
import { isDeadlock, mapDatabaseError } from '@/shared/db/map-database-error';
import { appointments, doctors } from '@/shared/db/schema';
import { actionFailure, type ActionFailure, type ActionResult } from '@/shared/lib/action-result';
import { generateSlots, type Slot } from '@/shared/lib/generate-slots';
import { bookAppointmentSchema } from '../lib/book-appointment-schema';

/** A time the patient can pick instead, as ISO instants (results cross to the client). */
export type SlotOption = { start: string; end: string };

export type BookedAppointment = {
  id: string;
  doctorId: string;
  start: string;
  end: string;
};

/** `SLOT_TAKEN` comes with the closest free times, so the patient can pick one in one click. */
export type SlotTakenFailure = ActionFailure & { code: 'SLOT_TAKEN'; alternatives: SlotOption[] };

export type BookAppointmentResult = ActionResult<BookedAppointment> | SlotTakenFailure;

/** How many alternatives a `SLOT_TAKEN` result offers. */
const ALTERNATIVE_COUNT = 3;
/** How far ahead to look for alternatives. */
const ALTERNATIVE_SEARCH_DAYS = 14;

function toSlotOption({ start, end }: Slot): SlotOption {
  return { start: start.toString(), end: end.toString() };
}

type BookableDoctor = { id: string; timeZone: string };

/** Bookable times of one doctor from the start of the requested day, with and without bookings. */
async function loadSlotsAround(
  doctor: BookableDoctor,
  start: Temporal.Instant,
  now: Temporal.Instant,
) {
  const from = start
    .toZonedDateTimeISO(doctor.timeZone)
    .toPlainDate()
    .toZonedDateTime({ timeZone: doctor.timeZone })
    .toInstant();
  const to = from.add({ hours: 24 * ALTERNATIVE_SEARCH_DAYS });
  const availability = (await loadAvailability([doctor.id], from, to)).get(doctor.id);
  if (!availability) return { candidates: [], free: [] };
  const input = { ...availability, doctorTimeZone: availability.timeZone, from, to, now };
  return { candidates: generateSlots({ ...input, booked: [] }), free: generateSlots(input) };
}

function slotTaken(free: readonly Slot[], start: Temporal.Instant): SlotTakenFailure {
  return {
    ...actionFailure('SLOT_TAKEN', 'That time was just booked by someone else.'),
    code: 'SLOT_TAKEN',
    alternatives: free
      .filter((slot) => Temporal.Instant.compare(slot.start, start) > 0)
      .slice(0, ALTERNATIVE_COUNT)
      .map(toSlotOption),
  };
}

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

/** Attempts at an insert that Postgres aborted to break a deadlock (see isDeadlock). */
const INSERT_ATTEMPTS = 3;

async function insertAppointment(values: typeof appointments.$inferInsert) {
  for (let attempt = 1; ; attempt++) {
    try {
      const [appointment] = await getDatabase()
        .insert(appointments)
        .values(values)
        .returning({ id: appointments.id });
      if (!appointment) throw new Error('Insert returned no appointment');
      return appointment;
    } catch (error) {
      // A retry sees the other booking as committed and fails cleanly with 23P01.
      if (!isDeadlock(error) || attempt >= INSERT_ATTEMPTS) throw error;
    }
  }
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
    if (candidates.some(isAt)) return slotTaken(free, start);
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
      return slotTaken((await loadSlotsAround(doctor, start, now)).free, start);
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
