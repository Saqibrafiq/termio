import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const sentry = {
  initializeSentry: vi.fn<() => void>(),
  captureClientError: vi.fn<(error: unknown, context: object) => void>(),
};
let browser: EventTarget & { location: { pathname: string } };

function emit(type: 'error' | 'unhandledrejection', detail: object) {
  browser.dispatchEvent(Object.assign(new Event(type), detail));
}

async function loadModule(dsn: string | undefined) {
  vi.doMock('@/shared/config/public-env', () => ({ SENTRY_DSN: dsn }));
  vi.doMock('./sentry-client', () => sentry);
  return import('./report-client-error');
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  browser = Object.assign(new EventTarget(), {
    location: { pathname: '/login' },
    requestIdleCallback: (callback: () => void) => setTimeout(callback, 0),
  });
  vi.stubGlobal('window', browser);
  vi.stubGlobal('document', { readyState: 'loading' });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it('holds errors from before the page has loaded and reports them as unhandled', async () => {
  const { startClientErrorReporting } = await loadModule('https://key@sentry.example/1');
  startClientErrorReporting();
  const error = new Error('early');
  const reason = new Error('rejected');
  emit('error', { error });
  emit('unhandledrejection', { reason });
  expect(sentry.initializeSentry).not.toHaveBeenCalled();

  browser.dispatchEvent(new Event('load'));
  await vi.waitFor(() => expect(sentry.captureClientError).toHaveBeenCalledTimes(2));

  const context = { pathname: '/login', isHandled: false };
  expect(sentry.captureClientError).toHaveBeenCalledWith(error, context);
  expect(sentry.captureClientError).toHaveBeenCalledWith(reason, context);
});

it('leaves errors with a digest to the server, which has already reported them', async () => {
  const { reportClientError } = await loadModule('https://key@sentry.example/1');
  reportClientError(Object.assign(new Error('masked'), { digest: '123' }));
  const error = new Error('render failed');
  reportClientError(error);

  await vi.waitFor(() => expect(sentry.captureClientError).toHaveBeenCalled());
  expect(sentry.captureClientError.mock.calls).toEqual([
    [error, { pathname: '/login', isHandled: true }],
  ]);
});

it('does nothing without a DSN', async () => {
  const { reportClientError, startClientErrorReporting } = await loadModule(undefined);
  startClientErrorReporting();
  browser.dispatchEvent(new Event('load'));
  reportClientError(new Error('render failed'));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(sentry.initializeSentry).not.toHaveBeenCalled();
});
