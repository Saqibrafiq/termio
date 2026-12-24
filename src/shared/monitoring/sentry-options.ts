import type { ErrorEvent } from '@sentry/nextjs';
import { SENTRY_DSN } from '@/shared/config/public-env';
import { scrubEvent } from './scrub-event';

type CollectNothing = {
  [
    category in
      | 'userInfo'
      | 'cookies'
      | 'httpHeaders'
      | 'urlQueryParams'
      | 'databaseQueryData'
      | 'queues'
      | 'stackFrameVariables'
  ]: false;
} & { httpBodies: []; graphQL: Record<'document' | 'variables', false> };

const COLLECT_NOTHING: CollectNothing = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  urlQueryParams: false,
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  httpBodies: [],
  graphQL: { document: false, variables: false },
};

/** Only what is needed to report errors: no breadcrumbs, sessions, request or device data. */
const ALLOWED_INTEGRATIONS = new Set([
  'BrowserApiErrors',
  'Dedupe',
  'DistDirRewriteFrames',
  'EventFilters',
  'FunctionToString',
  'GlobalHandlers',
  'LinkedErrors',
  'NextjsClientStackFrameNormalization',
  'OnUncaughtException',
  'OnUnhandledRejection',
]);

/** Sentry options shared by the browser and the server. Errors only: no tracing or replay. */
export const sentryOptions = {
  dsn: SENTRY_DSN,
  dataCollection: COLLECT_NOTHING,
  sendClientReports: false,
  integrations: <Integration extends { name: string }>(defaults: Integration[]) =>
    defaults.filter((integration) => ALLOWED_INTEGRATIONS.has(integration.name)),
  beforeSend: (event: ErrorEvent) => scrubEvent(event),
};
