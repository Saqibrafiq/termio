import { describe, expect, it } from 'vitest';
import { parseBuildEnvironment } from './build-env';

describe('parseBuildEnvironment', () => {
  it('needs nothing', () => {
    expect(parseBuildEnvironment({ SENTRY_AUTH_TOKEN: '' })).toEqual({});
  });

  it('rejects a token without its organisation and project', () => {
    expect(() =>
      parseBuildEnvironment({ SENTRY_AUTH_TOKEN: 'token', SENTRY_ORG: 'termio' }),
    ).toThrow(/SENTRY_PROJECT/);
  });
});
