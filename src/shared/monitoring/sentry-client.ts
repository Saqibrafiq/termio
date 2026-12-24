import { captureException, init, withScope } from '@sentry/nextjs';
import { toRoutePattern } from './route-pattern';
import { sentryOptions } from './sentry-options';

/** The browser SDK. Only loaded through `import()` in report-client-error.ts. */

let isInitialized = false;

export function initializeSentry(): void {
  if (isInitialized) return;
  isInitialized = true;
  init({
    ...sentryOptions,
    // Runs for every event, also the ones Sentry's own global handlers catch.
    initialScope: (scope) => {
      scope.addEventProcessor((event) => ({
        ...event,
        tags: { route: toRoutePattern(window.location.pathname), role: getRole(), ...event.tags },
      }));
      return scope;
    },
  });
}

/** The role the server rendered on the tab bar; pages without it (landing, login) have none. */
function getRole(): string {
  return document.querySelector('[data-user-role]')?.getAttribute('data-user-role') ?? 'unknown';
}

export function captureClientError(
  error: unknown,
  { pathname, isHandled }: { pathname: string; isHandled: boolean },
): void {
  withScope((scope) => {
    scope.setTag('route', toRoutePattern(pathname));
    captureException(error, { mechanism: { type: 'generic', handled: isHandled } });
  });
}
