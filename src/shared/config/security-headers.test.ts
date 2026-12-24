import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy, buildSecurityHeaders } from './security-headers';

function directive(policy: string, name: string) {
  return policy
    .split('; ')
    .find((entry) => entry.startsWith(`${name} `))
    ?.slice(name.length + 1);
}

describe('buildContentSecurityPolicy', () => {
  const production = buildContentSecurityPolicy({ isDevelopment: false });

  it('keeps everything on this site and blocks plugins, framing and base tags', () => {
    expect(directive(production, 'default-src')).toBe("'self'");
    expect(directive(production, 'object-src')).toBe("'none'");
    expect(directive(production, 'frame-ancestors')).toBe("'none'");
    expect(directive(production, 'base-uri')).toBe("'self'");
    expect(directive(production, 'form-action')).toBe("'self'");
    expect(directive(production, 'connect-src')).toBe("'self'");
  });

  it('never allows eval in production', () => {
    expect(directive(production, 'script-src')).not.toContain("'unsafe-eval'");
  });

  it('allows eval and the reload socket only in development', () => {
    const development = buildContentSecurityPolicy({ isDevelopment: true });
    expect(directive(development, 'script-src')).toContain("'unsafe-eval'");
    expect(directive(development, 'connect-src')).toContain('ws:');
  });
});

function headerNames(isDevelopment: boolean) {
  return buildSecurityHeaders({ isDevelopment }).map((header) => header.key);
}

describe('buildContentSecurityPolicy with Sentry', () => {
  it('allows connections to the host of the DSN, without its key', () => {
    const policy = buildContentSecurityPolicy({
      isDevelopment: false,
      sentryDsn: 'https://publickey@o1.ingest.de.sentry.io/42',
    });
    expect(directive(policy, 'connect-src')).toBe("'self' https://o1.ingest.de.sentry.io");
  });
});

describe('buildSecurityHeaders', () => {
  it('sends HSTS in production only', () => {
    expect(headerNames(false)).toContain('Strict-Transport-Security');
    expect(headerNames(true)).not.toContain('Strict-Transport-Security');
    expect(headerNames(false)).toEqual(
      expect.arrayContaining([
        'Content-Security-Policy',
        'X-Content-Type-Options',
        'Referrer-Policy',
        'Permissions-Policy',
        'X-Frame-Options',
        'Cross-Origin-Opener-Policy',
      ]),
    );
  });
});
