'use server';

import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Temporal } from 'temporal-polyfill';
import { actionFailure, type ActionResult } from '@/shared/lib/action-result';
import { getAuth } from '@/shared/auth/auth';
import { RATE_LIMITS } from '@/shared/config/policies';
import { getHomePath } from '@/shared/auth/session-user';
import { getSessionUser } from '@/shared/auth/session';
import { getSafeReturnPath } from '@/shared/lib/return-path';
import { reportServerError } from '@/shared/monitoring/report-server-error';
import {
  consumeRateLimit,
  getClientAddressKey,
  rateLimitedFailure,
} from '@/shared/security/rate-limit';

/** Demo sign-ins per visitor address share one limit (RATE_LIMITS.demoLogin). */
async function checkDemoLoginLimit(requestHeaders: Pick<Headers, 'get'>) {
  const decision = await consumeRateLimit({
    key: getClientAddressKey('demo-login', requestHeaders),
    limit: RATE_LIMITS.demoLogin,
    now: Temporal.Now.instant(),
  });
  return decision.isAllowed ? null : rateLimitedFailure(decision.retryAfterMinutes);
}

/**
 * Signs in as a fresh demo patient. A visitor who already is a demo patient keeps theirs,
 * so their bookings stay visible. Goes back to `returnTo` (for example a booking) when given.
 */
export async function continueAsPatientAction(formData?: FormData): Promise<ActionResult<never>> {
  const current = await getSessionUser();
  if (current?.role !== 'patient') {
    const requestHeaders = await headers();
    const limited = await checkDemoLoginLimit(requestHeaders);
    if (limited) return limited;
    try {
      await getAuth().api.signInDemoPatient({ headers: requestHeaders });
    } catch (error) {
      await reportServerError('Demo patient sign-in failed', error, {
        route: '/login',
        role: 'signed-out',
      });
      return actionFailure('UNKNOWN', 'We could not start the patient demo. Please try again.');
    }
  }
  redirect(getSafeReturnPath(formData?.get('returnTo')) ?? getHomePath('patient'));
}

/** Signs in to the shared demo doctor account. */
export async function continueAsDoctorAction(): Promise<ActionResult<never>> {
  const current = await getSessionUser();
  if (current?.role !== 'doctor') {
    const requestHeaders = await headers();
    const limited = await checkDemoLoginLimit(requestHeaders);
    if (limited) return limited;
    try {
      await getAuth().api.signInDemoDoctor({ headers: requestHeaders });
    } catch (error) {
      await reportServerError('Demo doctor sign-in failed', error, {
        route: '/login',
        role: 'signed-out',
      });
      return actionFailure('NOT_FOUND', 'The demo doctor is not available right now.');
    }
  }
  redirect(getHomePath('doctor'));
}

export async function signOutAction(): Promise<void> {
  await getAuth().api.signOut({ headers: await headers() });
  redirect('/login');
}
