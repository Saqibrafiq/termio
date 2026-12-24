import { describe, expect, it } from 'vitest';
import { getClientAddress } from './client-address';

describe('getClientAddress', () => {
  it('takes the first forwarded address', () => {
    const headers = new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' });
    expect(getClientAddress(headers)).toBe('203.0.113.7');
  });

  it('falls back to x-real-ip', () => {
    expect(getClientAddress(new Headers({ 'x-real-ip': ' 198.51.100.2 ' }))).toBe('198.51.100.2');
  });

  it('returns null without either header', () => {
    expect(getClientAddress(new Headers({ 'x-forwarded-for': ' ' }))).toBeNull();
  });
});
