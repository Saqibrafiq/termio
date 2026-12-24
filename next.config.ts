import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import { parseBuildEnvironment } from './src/shared/config/build-env';
import { env } from './src/shared/config/env';
import { buildSecurityHeaders } from './src/shared/config/security-headers';

const createNextConfig = (phase: string): NextConfig => ({
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: buildSecurityHeaders({
          isDevelopment: phase === PHASE_DEVELOPMENT_SERVER,
          sentryDsn: env.NEXT_PUBLIC_SENTRY_DSN,
        }),
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Keep Next.js from writing agent instruction files into the project.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
});

/**
 * With a DSN, Sentry's build step names the release and, when the deployment has a token,
 * uploads source maps and then deletes them so they are never public. It adds no
 * instrumentation: src/instrumentation*.ts and shared/monitoring decide what is reported.
 */
export default function nextConfig(phase: string): NextConfig {
  const config = createNextConfig(phase);
  if (!env.NEXT_PUBLIC_SENTRY_DSN) return config;
  const build = parseBuildEnvironment(process.env);
  return withSentryConfig(config, {
    org: build.SENTRY_ORG,
    project: build.SENTRY_PROJECT,
    authToken: build.SENTRY_AUTH_TOKEN,
    sourcemaps: { disable: !build.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
    autoInstrument: false,
    buildTimeInstrumentation: false,
    routeManifestInjection: false,
    suppressOnRouterTransitionStartWarning: true,
    telemetry: false,
    silent: true,
  });
}
