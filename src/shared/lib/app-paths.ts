/** Paths several features link to, kept in one place so no feature imports another. */

/** The `.ics` download of one appointment (served by `app/(app)/appointments/[id]/ics`). */
export function getAppointmentCalendarPath(appointmentId: string): string {
  return `/appointments/${appointmentId}/ics`;
}

/** Emails "sent" in demo mode (served by `app/(app)/demo/outbox`). */
export const DEMO_OUTBOX_PATH = '/demo/outbox';

/** What the demo stores (served by `app/(legal)/privacy`). */
export const PRIVACY_PATH = '/privacy';
