import 'server-only';
import { captureRequestError, init, withScope } from '@sentry/nextjs';
import type { Instrumentation } from 'next';
import { getAuth } from '@/shared/auth/auth';
import { toSessionUser } from '@/shared/auth/session-user';
import type { ReportedRole } from './report-server-error';
import { sentryOptions } from './sentry-options';

/** The server SDK. Only loaded by instrumentation.ts, and only when a DSN is set. */
export function initializeSentry(): void {
  init({ ...sentryOptions, enableOpenTelemetrySetup: false });
}

type RequestHeaders = Parameters<Instrumentation.onRequestError>[1]['headers'];

const ROLE_TIMEOUT_MILLISECONDS = 500;

/** Reads the role from the failed request's session; the database may be what failed. */
async function getRequestRole(requestHeaders: RequestHeaders): Promise<ReportedRole> {
  const cookie = requestHeaders.cookie;
  if (!cookie) return 'signed-out';
  const lookup = getAuth()
    .api.getSession({ headers: new Headers({ cookie: String(cookie) }) })
    .then((session): ReportedRole => toSessionUser(session?.user)?.role ?? 'signed-out')
    .catch((): ReportedRole => 'unknown');
  const timeout = new Promise<ReportedRole>((resolve) => {
    setTimeout(() => resolve('unknown'), ROLE_TIMEOUT_MILLISECONDS);
  });
  return Promise.race([lookup, timeout]);
}

export const reportRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const role = await getRequestRole(request.headers);
  withScope((scope) => {
    scope.setTags({ route: context.routePath, role });
    captureRequestError(error, request, context);
  });
};
