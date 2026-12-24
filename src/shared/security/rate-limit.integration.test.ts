import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { rateLimits } from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import { consumeRateLimit, getClientAddressKey } from './rate-limit';

const { database, close } = createTestDatabase({ maxConnections: 4 });
const limit = { maxAttempts: 3, windowMinutes: 10 };
const now = Temporal.Instant.from('2027-01-12T09:04:00Z');

beforeEach(() => resetTestDatabase(database));
afterAll(() => close());

describe('consumeRateLimit', () => {
  it('allows the limit, then refuses until the window ends', async () => {
    const decisions = [];
    for (let attempt = 0; attempt < 4; attempt += 1) {
      decisions.push(await consumeRateLimit({ key: 'test:a', limit, now }));
    }
    expect(decisions.map((decision) => decision.isAllowed)).toEqual([true, true, true, false]);
    expect(decisions[3]).toEqual({ isAllowed: false, retryAfterMinutes: 6 });

    const nextWindow = now.add({ minutes: 6 });
    expect(await consumeRateLimit({ key: 'test:a', limit, now: nextWindow })).toEqual({
      isAllowed: true,
    });
  });

  it('counts each key on its own', async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await consumeRateLimit({ key: 'test:a', limit, now });
    }
    expect(await consumeRateLimit({ key: 'test:b', limit, now })).toEqual({ isAllowed: true });
  });

  it('never lets parallel attempts past the limit', async () => {
    const decisions = await Promise.all(
      Array.from({ length: 8 }, () => consumeRateLimit({ key: 'test:parallel', limit, now })),
    );
    expect(decisions.filter((decision) => decision.isAllowed)).toHaveLength(3);
    const [row] = await database.select().from(rateLimits);
    expect(row?.attempts).toBe(8);
  });
});

describe('getClientAddressKey', () => {
  it('stores a hash, never the address itself', () => {
    const key = getClientAddressKey(
      'demo-login',
      new Headers({ 'x-forwarded-for': '203.0.113.7' }),
    );
    expect(key).toMatch(/^demo-login:address:[0-9a-f]{32}$/);
    expect(key).not.toContain('203.0.113.7');
    expect(key).toBe(
      getClientAddressKey('demo-login', new Headers({ 'x-forwarded-for': '203.0.113.7' })),
    );
  });
});
