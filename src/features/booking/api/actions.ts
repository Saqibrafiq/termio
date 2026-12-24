'use server';

import 'server-only';
import { after } from 'next/server';
import { Temporal } from 'temporal-polyfill';
import { getSessionUser } from '@/shared/auth/session';
import { sendAppointmentEmailInBackground } from '@/shared/email/send-appointment-email';
import type { BookAppointmentResult } from '../lib/book-appointment-result';
import { bookAppointment } from './book-appointment';

/**
 * Books the time chosen in the booking form (`useActionState`). Returns a typed result;
 * expected failures are never thrown. The confirmation email goes out after the response.
 */
export async function bookAppointmentAction(
  _previous: BookAppointmentResult | null,
  formData: FormData,
): Promise<BookAppointmentResult> {
  // No refresh() here: inside the intercepted modal it reloads the full page in production
  // (Next 16.5). The modal refreshes the profile when it closes instead.
  const result = await bookAppointment({
    input: Object.fromEntries(formData),
    user: await getSessionUser(),
    now: Temporal.Now.instant(),
  });
  if (result.ok) {
    const appointmentId = result.data.id;
    after(() => sendAppointmentEmailInBackground({ appointmentId, kind: 'confirmation' }));
  }
  return result;
}
