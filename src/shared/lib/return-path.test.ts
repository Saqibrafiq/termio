import { describe, expect, it } from 'vitest';
import { getSafeReturnPath } from './return-path';

describe('getSafeReturnPath', () => {
  it('keeps a path on this site with its query', () => {
    expect(getSafeReturnPath('/book/lena-hoffmann?slot=2027-01-12T09%3A20%3A00Z')).toBe(
      '/book/lena-hoffmann?slot=2027-01-12T09%3A20%3A00Z',
    );
  });

  it.each([
    ['another site', 'https://evil.example/book'],
    ['a protocol-relative URL', '//evil.example'],
    ['a backslash trick', '/\\evil.example'],
    ['a relative path', 'book/lena'],
    ['a control character', '/book\n/lena'],
    ['an empty value', ''],
    ['a non-string', 42],
  ])('rejects %s', (_case, value) => {
    expect(getSafeReturnPath(value)).toBeNull();
  });
});
