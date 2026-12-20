'use server';

import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { actionFailure, type ActionResult } from '@/shared/lib/action-result';
import { getAuth } from '@/shared/auth/auth';
import { getHomePath } from '@/shared/auth/session-user';
import { getSessionUser } from '@/shared/auth/session';

/**
 * Signs in as a fresh demo patient. A visitor who already is a demo patient keeps theirs,
 * so their bookings stay visible.
 */
export async function continueAsPatientAction(): Promise<ActionResult<never>> {
  const current = await getSessionUser();
  if (current?.role !== 'patient') {
    try {
      await getAuth().api.signInDemoPatient({ headers: await headers() });
    } catch {
      return actionFailure('UNKNOWN', 'We could not start the patient demo. Please try again.');
    }
  }
  redirect(getHomePath('patient'));
}

/** Signs in to the shared demo doctor account. */
export async function continueAsDoctorAction(): Promise<ActionResult<never>> {
  const current = await getSessionUser();
  if (current?.role !== 'doctor') {
    try {
      await getAuth().api.signInDemoDoctor({ headers: await headers() });
    } catch {
      return actionFailure('NOT_FOUND', 'The demo doctor is not available right now.');
    }
  }
  redirect(getHomePath('doctor'));
}

export async function signOutAction(): Promise<void> {
  await getAuth().api.signOut({ headers: await headers() });
  redirect('/login');
}
