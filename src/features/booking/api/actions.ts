'use server';

import 'server-only';
import { refresh } from 'next/cache';
import { Temporal } from 'temporal-polyfill';
import { getSessionUser } from '@/shared/auth/session';
import { bookAppointment, type BookAppointmentResult } from './book-appointment';

/**
 * Books the time chosen in the booking form (`useActionState`). Returns a typed result;
 * expected failures are never thrown.
 */
export async function bookAppointmentAction(
  _previous: BookAppointmentResult | null,
  formData: FormData,
): Promise<BookAppointmentResult> {
  const result = await bookAppointment({
    input: Object.fromEntries(formData),
    user: await getSessionUser(),
    now: Temporal.Now.instant(),
  });
  // Free times are read per request, so a router refresh is enough to show the new booking.
  if (result.ok) refresh();
  return result;
}
