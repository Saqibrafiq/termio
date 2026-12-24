import 'server-only';
import { createHmac } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { Temporal } from 'temporal-polyfill';
import {
  getRateLimitRetryMinutes,
  getRateLimitWindowStart,
  type RateLimit,
} from '@/shared/config/policies';
import { getServerEnvironment } from '@/shared/config/server-env';
import { getDatabase } from '@/shared/db/client';
import { rateLimits } from '@/shared/db/schema';
import { actionFailure, type ActionFailure } from '@/shared/lib/action-result';
import { getClientAddress } from '@/shared/lib/client-address';

export type RateLimitDecision =
  { isAllowed: true } | { isAllowed: false; retryAfterMinutes: number };

/**
 * Counts one attempt for `key` in the current window and says whether it is allowed. A single
 * upsert does the counting, so parallel requests cannot slip past the limit.
 */
export async function consumeRateLimit({
  key,
  limit,
  now,
}: {
  key: string;
  limit: RateLimit;
  now: Temporal.Instant;
}): Promise<RateLimitDecision> {
  const windowStart = new Date(getRateLimitWindowStart(now, limit).epochMilliseconds);
  const [row] = await getDatabase()
    .insert(rateLimits)
    .values({ key, windowStart, attempts: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { attempts: sql`${rateLimits.attempts} + 1` },
    })
    .returning({ attempts: rateLimits.attempts });
  const attempts = row?.attempts ?? 1;
  return attempts <= limit.maxAttempts
    ? { isAllowed: true }
    : { isAllowed: false, retryAfterMinutes: getRateLimitRetryMinutes(now, limit) };
}

/** The `RATE_LIMITED` failure for a refused attempt. */
export function rateLimitedFailure(retryAfterMinutes: number): ActionFailure {
  const wait = retryAfterMinutes === 1 ? 'a minute' : `${retryAfterMinutes} minutes`;
  return actionFailure('RATE_LIMITED', `Too many attempts. Please wait ${wait} and try again.`);
}

/**
 * Rate-limit key for the visitor's address. The address is stored only as a keyed hash, so the
 * table never holds IP addresses. Visitors without an address share one key.
 */
export function getClientAddressKey(scope: string, headers: Pick<Headers, 'get'>): string {
  const address = getClientAddress(headers) ?? 'unknown';
  const digest = createHmac('sha256', getServerEnvironment().BETTER_AUTH_SECRET)
    .update(address)
    .digest('hex')
    .slice(0, 32);
  return `${scope}:address:${digest}`;
}
