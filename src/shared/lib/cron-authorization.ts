import { createHash, timingSafeEqual } from 'node:crypto';

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

/**
 * True when a scheduled job's request carries `Authorization: Bearer <CRON_SECRET>`. Without a
 * configured secret nothing is authorized. Compared in constant time (on hashes, so the
 * lengths always match) so the secret can't be guessed from response times.
 */
export function isAuthorizedCronRequest(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || !authorization) return false;
  return timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`));
}
