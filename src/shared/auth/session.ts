import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { getAuth } from './auth';
import { getHomePath, toSessionUser, type SessionUser, type UserRole } from './session-user';

/** The signed-in user for this request, or null. Deduplicated per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Read the request first: it makes the caller dynamic before auth (and the database) is touched.
  const requestHeaders = await headers();
  const result = await getAuth().api.getSession({ headers: requestHeaders });
  return result ? toSessionUser(result.user) : null;
});

/**
 * Guards a page: signed-out visitors go to /login, the other role goes to its own home.
 * Server Actions check roles themselves and return UNAUTHORIZED / FORBIDDEN instead.
 */
export async function requireRole(role: UserRole): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.role !== role) redirect(getHomePath(user.role));
  return user;
}

/** Guards a page open to both roles: signed-out visitors go to /login. */
export async function requireSignedIn(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  return user;
}
