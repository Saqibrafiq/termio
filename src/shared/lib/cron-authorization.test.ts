import { describe, expect, it } from 'vitest';
import { isAuthorizedCronRequest } from './cron-authorization';

const SECRET = 'a-long-random-cron-secret-for-tests-only';

describe('isAuthorizedCronRequest', () => {
  it('accepts the bearer secret', () => {
    expect(isAuthorizedCronRequest(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it('rejects a missing header, a wrong secret and the secret without the scheme', () => {
    expect(isAuthorizedCronRequest(null, SECRET)).toBe(false);
    expect(isAuthorizedCronRequest('Bearer wrong', SECRET)).toBe(false);
    expect(isAuthorizedCronRequest(SECRET, SECRET)).toBe(false);
  });

  it('rejects everything when no secret is configured', () => {
    expect(isAuthorizedCronRequest('Bearer ', undefined)).toBe(false);
    expect(isAuthorizedCronRequest('Bearer undefined', undefined)).toBe(false);
  });
});
