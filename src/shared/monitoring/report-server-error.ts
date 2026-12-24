import 'server-only';
import { captureException, flush, withScope } from '@sentry/nextjs';
import type { UserRole } from '@/shared/auth/session-user';
import { env } from '@/shared/config/env';

/** `system` is for scheduled jobs and background work, `unknown` when the role was not read. */
export type ReportedRole = UserRole | 'signed-out' | 'system' | 'unknown';

const FLUSH_TIMEOUT_MILLISECONDS = 1000;

/**
 * Logs and reports an unexpected error that the app handles itself (it shows a message or
 * carries on), so it never reaches Next's `onRequestError`. Waits briefly for the report to
 * leave, because a serverless function may be frozen right after it answers.
 */
export async function reportServerError(
  message: string,
  error: unknown,
  { route, role = 'unknown' }: { route: string; role?: ReportedRole },
): Promise<void> {
  console.error(message, error);
  if (!env.NEXT_PUBLIC_SENTRY_DSN) return;
  withScope((scope) => {
    scope.setTags({ route, role });
    captureException(error);
  });
  await flush(FLUSH_TIMEOUT_MILLISECONDS);
}
