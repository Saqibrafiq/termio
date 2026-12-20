import { Temporal } from 'temporal-polyfill';
import { buildCalendarFile } from '@/features/appointments';
import { getAppointmentCalendarEvent } from '@/features/appointments/server';
import { getSessionUser } from '@/features/auth/server';
import { env } from '@/shared/config/env';

/** Downloads one appointment as an iCalendar file (RFC 5545), for its patient or doctor. */
export async function GET(_request: Request, { params }: RouteContext<'/appointments/[id]/ics'>) {
  const user = await getSessionUser();
  if (!user) return new Response('Please sign in.', { status: 401 });
  const result = await getAppointmentCalendarEvent({ id: (await params).id, user });
  if (!result) return new Response('Appointment not found.', { status: 404 });

  const file = buildCalendarFile({
    event: result.event,
    now: Temporal.Now.instant(),
    uidDomain: new URL(env.NEXT_PUBLIC_SITE_URL).hostname,
  });
  return new Response(file, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="termio-appointment-${result.date}.ics"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
