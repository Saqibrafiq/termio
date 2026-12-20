'use server';

import 'server-only';
import { Temporal } from 'temporal-polyfill';
import { getSessionUser } from '@/shared/auth/session';
import type { BookAppointmentResult } from '../lib/book-appointment-result';
import { bookAppointment } from './book-appointment';

/**
 * Books the time chosen in the booking form (`useActionState`). Returns a typed result;
 * expected failures are never thrown.
 */
export async function bookAppointmentAction(
  _previous: BookAppointmentResult | null,
  formData: FormData,
): Promise<BookAppointmentResult> {
  // No refresh() here: inside the intercepted modal it reloads the full page in production
  // (Next 16.5). The modal refreshes the profile when it closes instead.
  return bookAppointment({
    input: Object.fromEntries(formData),
    user: await getSessionUser(),
    now: Temporal.Now.instant(),
  });
}
