/**
 * The visitor's address from the request headers: the first `x-forwarded-for` entry, else
 * `x-real-ip`. Only trustworthy behind a proxy that sets these headers itself, as Vercel
 * does (ADR 0009); without one a client can send any value.
 */
export function getClientAddress(headers: Pick<Headers, 'get'>): string | null {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  return headers.get('x-real-ip')?.trim() || null;
}
