const BASE = 'http://termio.invalid';

/**
 * A path on this site to return to after signing in, or null. Rejects anything that could
 * leave the site (`//evil.example`, `https://…`, `/\evil.example`), so it is safe to redirect to.
 */
export function getSafeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
  if ([...value].some((character) => character === '\\' || character.charCodeAt(0) < 32)) {
    return null;
  }
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return null;
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}
