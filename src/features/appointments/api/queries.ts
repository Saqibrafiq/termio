import 'server-only';
import { and, asc, eq, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { SessionUser } from '@/shared/auth/session-user';
import { CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import { appointments, doctors, specialties } from '@/shared/db/schema';
import { formatShortDate, formatTime, formatTimeZoneCity } from '@/shared/lib/format-date-time';
import type { CalendarEvent } from '../lib/build-calendar-file';
import type { PatientAppointment } from '../lib/patient-appointments';

const appointmentIdSchema = z.uuid();

/**
 * One appointment as a calendar event, for its patient or its doctor only; null for anyone
 * else, an unknown id or a malformed one (the caller answers 404 either way, so ids of other
 * people's appointments are not confirmed).
 */
export async function getAppointmentCalendarEvent({
  id,
  user,
}: {
  id: string;
  user: SessionUser;
}): Promise<{ event: CalendarEvent; date: string } | null> {
  if (!appointmentIdSchema.safeParse(id).success) return null;
  const [row] = await getDatabase()
    .select({
      id: appointments.id,
      period: appointments.period,
      status: appointments.status,
      version: appointments.version,
      doctorName: doctors.displayName,
      specialtyName: specialties.name,
      practiceName: doctors.practiceName,
      address: doctors.address,
      timeZone: doctors.timezone,
    })
    .from(appointments)
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(specialties, eq(specialties.id, doctors.specialtyId))
    .where(
      and(
        eq(appointments.id, id),
        or(eq(appointments.patientId, user.id), eq(doctors.userId, user.id)),
      ),
    );
  if (!row) return null;

  const { start, end } = row.period;
  const deadline = start.subtract({ hours: CANCELLATION_WINDOW_HOURS });
  const deadlineDate = deadline.toZonedDateTimeISO(row.timeZone).toPlainDate().toString();
  return {
    date: start.toZonedDateTimeISO(row.timeZone).toPlainDate().toString(),
    event: {
      id: row.id,
      start,
      end,
      title: `Appointment with ${row.doctorName}`,
      location: `${row.practiceName}, ${row.address}`,
      description: [
        `${row.specialtyName} at ${row.practiceName}.`,
        `Free cancellation until ${formatShortDate(deadlineDate)}, ${formatTime(deadline, row.timeZone)} (${formatTimeZoneCity(row.timeZone)} time).`,
        'Booked with Termio, a demo with fictional doctors.',
      ].join('\n'),
      isCancelled: row.status === 'cancelled',
      sequence: Math.max(0, row.version - 1),
    },
  };
}

/** All of a patient's appointments (any status) with the doctor details the list shows. */
export async function listPatientAppointments(patientId: string): Promise<PatientAppointment[]> {
  const rows = await getDatabase()
    .select({
      id: appointments.id,
      period: appointments.period,
      status: appointments.status,
      version: appointments.version,
      doctorId: doctors.id,
      slug: doctors.slug,
      displayName: doctors.displayName,
      specialtyName: specialties.name,
      address: doctors.address,
      city: doctors.city,
      practicePhone: doctors.practicePhone,
      timeZone: doctors.timezone,
    })
    .from(appointments)
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(specialties, eq(specialties.id, doctors.specialtyId))
    .where(eq(appointments.patientId, patientId))
    .orderBy(asc(sql`lower(${appointments.period})`));
  return rows.map(({ id, period, status, version, doctorId, ...doctor }) => ({
    id,
    start: period.start.toString(),
    end: period.end.toString(),
    status,
    version,
    doctor: { id: doctorId, ...doctor },
  }));
}
