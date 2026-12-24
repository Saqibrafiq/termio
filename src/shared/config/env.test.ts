import { describe, expect, it } from 'vitest';
import { parseEnvironment } from './env';

describe('parseEnvironment', () => {
  it('fills in defaults when optional variables are missing', () => {
    expect(parseEnvironment({})).toEqual({
      NODE_ENV: 'development',
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    });
  });

  it('treats an empty Sentry DSN as not set and rejects one that is not a url', () => {
    expect(parseEnvironment({ NEXT_PUBLIC_SENTRY_DSN: '' }).NEXT_PUBLIC_SENTRY_DSN).toBeUndefined();
    expect(() => parseEnvironment({ NEXT_PUBLIC_SENTRY_DSN: 'nope' })).toThrow(
      /NEXT_PUBLIC_SENTRY_DSN/,
    );
  });

  it('rejects a site url that is not a url', () => {
    expect(() => parseEnvironment({ NEXT_PUBLIC_SITE_URL: 'not a url' })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });
});
