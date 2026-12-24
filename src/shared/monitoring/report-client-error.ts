import { SENTRY_DSN } from '@/shared/config/public-env';

/**
 * Browser error reporting that stays out of the first load: the Sentry SDK is fetched once the
 * page is loaded and idle, or as soon as there is an error to report. Until then a small
 * listener keeps the errors.
 */

const MAX_PENDING_ERRORS = 10;

type PendingError = { error: unknown; pathname: string; isHandled: boolean };

let pending: PendingError[] = [];
let isReady = false;
let loading: Promise<void> | undefined;

function hold(error: unknown, isHandled: boolean) {
  if (pending.length < MAX_PENDING_ERRORS) {
    pending.push({ error, pathname: window.location.pathname, isHandled });
  }
}

function holdUncaught(error: unknown) {
  hold(error, false);
  // Before that, the SDK would compete with the page for the network; loadWhenIdle follows.
  if (document.readyState === 'complete') void loadSentry();
}

const handleEarlyError = (event: ErrorEvent) => holdUncaught(event.error ?? event.message);
const handleEarlyRejection = (event: PromiseRejectionEvent) => holdUncaught(event.reason);

function loadSentry(): Promise<void> {
  loading ??= import('./sentry-client')
    .then(({ initializeSentry, captureClientError }) => {
      window.removeEventListener('error', handleEarlyError);
      window.removeEventListener('unhandledrejection', handleEarlyRejection);
      initializeSentry();
      isReady = true;
      for (const { error, ...context } of pending) captureClientError(error, context);
      pending = [];
    })
    .catch(() => {
      // Blocked or offline. Reporting must never break the page; the next error tries again.
      loading = undefined;
    });
  return loading;
}

function loadWhenIdle() {
  // Safari has no requestIdleCallback.
  if ('requestIdleCallback' in window) window.requestIdleCallback(() => void loadSentry());
  else setTimeout(() => void loadSentry(), 1000);
}

/** Called once before hydration (instrumentation-client.ts). Does nothing without a DSN. */
export function startClientErrorReporting(): void {
  if (!SENTRY_DSN) return;
  window.addEventListener('error', handleEarlyError);
  window.addEventListener('unhandledrejection', handleEarlyRejection);
  if (document.readyState === 'complete') loadWhenIdle();
  else window.addEventListener('load', loadWhenIdle, { once: true });
}

/**
 * Reports an error an error page caught. Errors with a digest come from the server, which has
 * already reported the original (the browser only gets a masked copy).
 */
export function reportClientError(error: unknown): void {
  if (!SENTRY_DSN) return;
  if (error instanceof Error && 'digest' in error && error.digest) return;
  if (isReady) {
    const { pathname } = window.location;
    void import('./sentry-client').then((sentry) =>
      sentry.captureClientError(error, { pathname, isHandled: true }),
    );
    return;
  }
  hold(error, true);
  void loadSentry();
}
