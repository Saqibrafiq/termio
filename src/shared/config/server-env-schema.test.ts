import { describe, expect, it } from 'vitest';
import { parseServerEnvironment } from './server-env-schema';

describe('parseServerEnvironment', () => {
  it('accepts a postgres connection string', () => {
    const url = 'postgres://termio:termio@localhost:5432/termio';
    expect(parseServerEnvironment({ DATABASE_URL: url })).toEqual({ DATABASE_URL: url });
  });

  it('names the variable when the database url is missing', () => {
    expect(() => parseServerEnvironment({})).toThrow(/DATABASE_URL/);
  });

  it('rejects a connection string for another database', () => {
    expect(() => parseServerEnvironment({ DATABASE_URL: 'mysql://localhost/termio' })).toThrow(
      /postgres/,
    );
  });
});
