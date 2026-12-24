import 'server-only';
import { and, asc, eq, sql } from 'drizzle-orm';
import { cache } from 'react';
import { Temporal } from 'temporal-polyfill';
import { MIN_BOOKING_LEAD_HOURS } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import { loadAvailability } from '@/shared/db/load-availability';
import { appointments, doctors, user } from '@/shared/db/schema';
import { generateSlots } from '@/shared/lib/generate-slots';
import { buildSchedule, type Schedule } from '../lib/build-schedule';
import type { ScheduleAppointment } from '../lib/schedule-types';

/** The signed-in doctor's own profile, as the portal needs it. */
export type ScheduleDoctor = {
  id: string;
  slug: string;
  displayName: string;
  practiceName: string;
  address: string;
  city: string;
  timeZone: string;
  slotMinutes: number;
};

/** The doctor profile that belongs to a user account, or null. Deduplicated per request. */
export const getDoctorForUser = cache(async (userId: string): Promise<ScheduleDoctor | null> => {
  const [doctor] = await getDatabase()
    .select({
      id: doctors.id,
      slug: doctors.slug,
      displayName: doctors.displayName,
      practiceName: doctors.practiceName,
      address: doctors.address,
      city: doctors.city,
      timeZone: doctors.timezone,
      slotMinutes: doctors.slotMinutes,
    })
    .from(doctors)
    .where(eq(doctors.userId, userId));
  return doctor ?? null;
});

const ISO_UTC = 'YYYY-MM-DD"T"HH24:MI:SS"Z"';

/**
 * A doctor's appointments that overlap [from, to), cancelled ones included, soonest first,
 * with each patient's earlier visits to this doctor (for the appointment sheet).
 */
export async function listScheduleAppointments({
  doctorId,
  from,
  to,
}: {
  doctorId: string;
  from: Temporal.Instant;
  to: Temporal.Instant;
}): Promise<ScheduleAppointment[]> {
  const earlier = sql`
    from ${appointments} as earlier
    where earlier.doctor_id = ${appointments.doctorId}
      and earlier.patient_id = ${appointments.patientId}
      and earlier.status <> 'cancelled'
      and upper(earlier.period) <= lower(${appointments.period})`;
  const rows = await getDatabase()
    .select({
      id: appointments.id,
      period: appointments.period,
      status: appointments.status,
      reason: appointments.reason,
      createdAt: appointments.createdAt,
      patientName: user.name,
      earlierVisits: sql<number>`(select count(*)::int ${earlier})`,
      lastVisitAt: sql<
        string | null
      >`(select to_char(max(lower(earlier.period)) at time zone 'UTC', ${ISO_UTC}) ${earlier})`,
    })
    .from(appointments)
    .innerJoin(user, eq(user.id, appointments.patientId))
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        sql`${appointments.period} && tstzrange(${from.toString()}::timestamptz, ${to.toString()}::timestamptz, '[)')`,
      ),
    )
    .orderBy(asc(sql`lower(${appointments.period})`));
  return rows.map(({ period, createdAt, ...row }) => ({
    ...row,
    start: period.start.toString(),
    end: period.end.toString(),
    bookedAt: Temporal.Instant.fromEpochMilliseconds(createdAt.getTime()).toString(),
  }));
}

/**
 * The doctor's calendar for consecutive days (local dates): opening hours, breaks, time off,
 * appointments, how full each day is and which times are still free.
 */
export async function loadSchedule({
  doctor,
  dates,
  now,
}: {
  doctor: ScheduleDoctor;
  dates: string[];
  now: Temporal.Instant;
}): Promise<Schedule> {
  const first = Temporal.PlainDate.from(dates[0] ?? now.toZonedDateTimeISO(doctor.timeZone));
  const last = Temporal.PlainDate.from(dates.at(-1) ?? first);
  const from = first.toZonedDateTime({ timeZone: doctor.timeZone }).toInstant();
  const to = last.add({ days: 1 }).toZonedDateTime({ timeZone: doctor.timeZone }).toInstant();

  const [availabilities, scheduleAppointments] = await Promise.all([
    loadAvailability([doctor.id], from, to),
    listScheduleAppointments({ doctorId: doctor.id, from, to }),
  ]);
  const availability = availabilities.get(doctor.id);
  const input = {
    rules: availability?.rules ?? [],
    timeOff: availability?.timeOff ?? [],
    booked: availability?.booked ?? [],
    doctorTimeZone: doctor.timeZone,
    slotMinutes: availability?.slotMinutes ?? doctor.slotMinutes,
    from,
    to,
  };
  return buildSchedule({
    dates,
    timeZone: doctor.timeZone,
    rules: input.rules,
    timeOff: input.timeOff,
    appointments: scheduleAppointments,
    // Every slot of the opening hours: as seen from before the range, without bookings.
    capacity: generateSlots({
      ...input,
      booked: [],
      now: from.subtract({ hours: MIN_BOOKING_LEAD_HOURS }),
    }),
    free: generateSlots({ ...input, now }),
    now,
  });
}

/** How many appointments (not cancelled) a doctor has on a local date, for the Today badge. */
export async function countAppointmentsOn({
  doctor,
  date,
}: {
  doctor: ScheduleDoctor;
  date: string;
}): Promise<number> {
  const day = Temporal.PlainDate.from(date);
  const from = day.toZonedDateTime({ timeZone: doctor.timeZone }).toInstant().toString();
  const to = day
    .add({ days: 1 })
    .toZonedDateTime({ timeZone: doctor.timeZone })
    .toInstant()
    .toString();
  const [row] = await getDatabase()
    .select({ total: sql<number>`count(*)::int` })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctor.id),
        sql`${appointments.status} <> 'cancelled'`,
        sql`lower(${appointments.period}) >= ${from}::timestamptz`,
        sql`lower(${appointments.period}) < ${to}::timestamptz`,
      ),
    );
  return row?.total ?? 0;
}
