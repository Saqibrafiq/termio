import { describe, expect, it } from 'vitest';
import { parseServerEnvironment } from './server-env-schema';

const valid = {
  DATABASE_URL: 'postgres://termio:termio@localhost:5433/termio',
  BETTER_AUTH_SECRET: 'a'.repeat(32),
};

describe('parseServerEnvironment', () => {
  it('accepts a postgres url and a long enough secret, and defaults the site url', () => {
    expect(parseServerEnvironment(valid)).toEqual({
      ...valid,
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    });
  });

  it('names the variable when the database url is missing', () => {
    expect(() => parseServerEnvironment({ ...valid, DATABASE_URL: undefined })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('rejects a connection string for another database', () => {
    expect(() =>
      parseServerEnvironment({ ...valid, DATABASE_URL: 'mysql://localhost/termio' }),
    ).toThrow(/postgres/);
  });

  it('rejects an auth secret shorter than 32 characters', () => {
    expect(() => parseServerEnvironment({ ...valid, BETTER_AUTH_SECRET: 'short' })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });
});
