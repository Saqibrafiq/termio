/**
 * Security headers for every response (set in next.config.ts). The Content Security Policy
 * has no nonces: they would force every page to render per request and rule out the static
 * shells of Cache Components, so inline scripts are allowed and everything else is locked
 * to this site (ADR 0009).
 */

type Header = { key: string; value: string };
type PolicyOptions = {
  isDevelopment: boolean;
  /** Browser error reports go to this DSN's host. */
  sentryDsn?: string;
};

export function buildContentSecurityPolicy({ isDevelopment, sentryDsn }: PolicyOptions): string {
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    // 'unsafe-inline': Next.js inlines the page data as scripts. 'wasm-unsafe-eval': the
    // Lottie player renders with WebAssembly. 'unsafe-eval' only for React's dev tooling.
    'script-src': [
      "'self'",
      "'unsafe-inline'",
      "'wasm-unsafe-eval'",
      ...(isDevelopment ? ["'unsafe-eval'"] : []),
    ],
    // Motion, Base UI and the email previews set inline styles.
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'"],
    'connect-src': [
      "'self'",
      ...(sentryDsn ? [new URL(sentryDsn).origin] : []),
      ...(isDevelopment ? ['ws:'] : []),
    ],
    'media-src': ["'self'"],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
    'frame-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(' ')}`)
    .join('; ');
}

export function buildSecurityHeaders(options: PolicyOptions): Header[] {
  return [
    { key: 'Content-Security-Policy', value: buildContentSecurityPolicy(options) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
    },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    ...(options.isDevelopment
      ? []
      : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]),
  ];
}
