import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Cheap redirect for visitors without a session cookie. It only checks that a cookie
 * exists; pages and actions verify the session and role themselves (requireRole).
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const login = new URL('/login', request.url);
    login.searchParams.set('returnTo', `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/doctor', '/doctor/:path*', '/appointments/:path*', '/book/:path*', '/demo/:path*'],
};
