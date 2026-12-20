/** Paths several features link to, kept in one place so no feature imports another. */

/** The `.ics` download of one appointment (served by `app/(app)/appointments/[id]/ics`). */
export function getAppointmentCalendarPath(appointmentId: string): string {
  return `/appointments/${appointmentId}/ics`;
}
