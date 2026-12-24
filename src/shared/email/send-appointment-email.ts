import 'server-only';
import { eq } from 'drizzle-orm';
import type { Temporal } from 'temporal-polyfill';
import { getServerEnvironment } from '@/shared/config/server-env';
import { getDatabase } from '@/shared/db/client';
import { appointments, doctors, specialties, user } from '@/shared/db/schema';
import { getAppointmentCalendarPath } from '@/shared/lib/app-paths';
import { reportServerError } from '@/shared/monitoring/report-server-error';
import type { AppointmentEmailKind } from './appointment-email-content';
import { deliverEmail } from './deliver-email';
import type { EmailDelivery } from './email-delivery';
import { renderAppointmentEmail } from './render-appointment-email';

type AppointmentEmailRequest = {
  appointmentId: string;
  kind: AppointmentEmailKind;
  previousStart?: Temporal.Instant;
};

/**
 * Emails the patient about one of their appointments, using its current state in the
 * database: booked, moved (pass `previousStart`), cancelled (by either side) or a reminder.
 * Shared by booking, appointments, the doctor portal and the reminder job, so no feature
 * imports another. Returns null when the appointment no longer exists.
 */
export async function sendAppointmentEmail({
  appointmentId,
  kind,
  previousStart,
}: AppointmentEmailRequest): Promise<EmailDelivery | null> {
  const [row] = await getDatabase()
    .select({
      period: appointments.period,
      cancelledBy: appointments.cancelledBy,
      cancelReason: appointments.cancelReason,
      patientName: user.name,
      patientEmail: user.email,
      patientIsDemo: user.isDemo,
      doctorSlug: doctors.slug,
      displayName: doctors.displayName,
      specialtyName: specialties.name,
      practiceName: doctors.practiceName,
      address: doctors.address,
      city: doctors.city,
      practicePhone: doctors.practicePhone,
      timeZone: doctors.timezone,
    })
    .from(appointments)
    .innerJoin(user, eq(user.id, appointments.patientId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(specialties, eq(specialties.id, doctors.specialtyId))
    .where(eq(appointments.id, appointmentId));
  if (!row) return null;

  const siteUrl = getServerEnvironment().NEXT_PUBLIC_SITE_URL;
  const link = (path: string) => new URL(path, siteUrl).toString();
  const email = await renderAppointmentEmail({
    kind,
    patientName: row.patientName,
    doctor: {
      displayName: row.displayName,
      specialtyName: row.specialtyName,
      practiceName: row.practiceName,
      address: row.address,
      city: row.city,
      practicePhone: row.practicePhone,
      timeZone: row.timeZone,
    },
    start: row.period.start,
    end: row.period.end,
    previousStart,
    cancelledBy: row.cancelledBy ?? undefined,
    cancelReason: row.cancelReason,
    links: {
      appointments: link('/appointments'),
      calendar: link(getAppointmentCalendarPath(appointmentId)),
      doctorProfile: link(`/doctors/${row.doctorSlug}`),
    },
  });

  return deliverEmail({
    recipient: { address: row.patientEmail, isDemo: row.patientIsDemo },
    email,
    kind,
    appointmentId,
  });
}

/**
 * For `after()`: the appointment is already saved and the visitor has their answer, so a failed
 * email is reported instead of thrown.
 */
export async function sendAppointmentEmailInBackground(
  request: AppointmentEmailRequest,
): Promise<void> {
  try {
    await sendAppointmentEmail(request);
  } catch (error) {
    await reportServerError('Sending an appointment email failed', error, {
      route: `email/${request.kind}`,
      role: 'system',
    });
  }
}
