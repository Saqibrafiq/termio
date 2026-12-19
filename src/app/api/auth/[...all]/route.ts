import { getAuth } from '@/features/auth/server';

/** Better Auth's HTTP routes (session, sign out). Demo sign-in is server-only and not here. */
export function GET(request: Request) {
  return getAuth().handler(request);
}

export function POST(request: Request) {
  return getAuth().handler(request);
}
