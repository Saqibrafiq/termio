import type { ErrorEvent } from '@sentry/nextjs';

type ExceptionValue = NonNullable<NonNullable<ErrorEvent['exception']>['values']>[number];
type StackFrame = NonNullable<NonNullable<ExceptionValue['stacktrace']>['frames']>[number];

const REDACTED = '[redacted]';
const ALLOWED_TAGS = ['route', 'role'];

/** A url or path without its query string and hash. */
export function stripQuery(url: string): string {
  return url.replace(/[?#].*$/s, '');
}

/**
 * Removes values a person may have typed from an error message: bound query parameters
 * (Drizzle appends them after "params:", including the reason for a visit), quoted input in
 * Postgres errors, email and IP addresses, and query strings of urls.
 */
export function scrubMessage(message: string): string {
  return message
    .replace(/\bparams: .*$/s, `params: ${REDACTED}`)
    .replace(/(: )"[^"]*"/g, `$1"${REDACTED}"`)
    .replace(/(\bhttps?:\/\/[^\s?#"']+)[?#][^\s"']*/g, '$1')
    .replace(/[^\s@"'<>()]+@[^\s@"'<>()]+\.[^\s@"'<>()]+/g, REDACTED)
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, REDACTED)
    .replace(/(?<![\w:])(?:[\da-f]{0,4}:){2,7}[\da-f]{0,4}(?!\w)/gi, REDACTED);
}

function scrubFrame(frame: StackFrame): StackFrame {
  return {
    filename: frame.filename && stripQuery(frame.filename),
    abs_path: frame.abs_path && stripQuery(frame.abs_path),
    function: frame.function,
    module: frame.module,
    lineno: frame.lineno,
    colno: frame.colno,
    in_app: frame.in_app,
    debug_id: frame.debug_id,
  };
}

function scrubException(exception: ExceptionValue): ExceptionValue {
  return {
    type: exception.type,
    value: exception.value && scrubMessage(exception.value),
    mechanism: exception.mechanism && {
      type: exception.mechanism.type,
      handled: exception.mechanism.handled,
    },
    stacktrace: exception.stacktrace && { frames: exception.stacktrace.frames?.map(scrubFrame) },
  };
}

/**
 * Builds the event that leaves the app from an allow-list: what broke, where in the code, and
 * on which route and for which role. Everything else is dropped (user, request, cookies,
 * headers, breadcrumbs, local variables, extra data), including fields a later SDK version
 * may add.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const tags = Object.fromEntries(
    Object.entries(event.tags ?? {}).filter(([name]) => ALLOWED_TAGS.includes(name)),
  );
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    environment: event.environment,
    release: event.release,
    sdk: event.sdk && { ...event.sdk, settings: { infer_ip: 'never' } },
    debug_meta: event.debug_meta,
    message: event.message && scrubMessage(event.message),
    transaction: typeof tags.route === 'string' ? tags.route : undefined,
    tags,
    exception: event.exception && { values: event.exception.values?.map(scrubException) },
  };
}
