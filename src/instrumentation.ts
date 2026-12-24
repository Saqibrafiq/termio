import type { Instrumentation } from 'next';
import { env } from '@/shared/config/env';

/** Starts error reporting on the server. Without a DSN nothing is loaded or sent. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !env.NEXT_PUBLIC_SENTRY_DSN) return;
  const { initializeSentry } = await import('@/shared/monitoring/sentry-server');
  initializeSentry();
}

/** Every uncaught error in pages, Server Actions, route handlers and the proxy. */
export const onRequestError: Instrumentation.onRequestError = async (...details) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !env.NEXT_PUBLIC_SENTRY_DSN) return;
  const { reportRequestError } = await import('@/shared/monitoring/sentry-server');
  await reportRequestError(...details);
};
