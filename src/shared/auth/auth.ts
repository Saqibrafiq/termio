import 'server-only';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { getServerEnvironment } from '@/shared/config/server-env';
import { getDatabase } from '@/shared/db/client';
import { account, session, user, verification } from '@/shared/db/schema';
import { demoSignIn } from './demo-sign-in-plugin';

const DAY_IN_SECONDS = 60 * 60 * 24;

function createAuth() {
  const environment = getServerEnvironment();
  return betterAuth({
    appName: 'Termio',
    baseURL: environment.BETTER_AUTH_URL ?? environment.NEXT_PUBLIC_SITE_URL,
    secret: environment.BETTER_AUTH_SECRET,
    database: drizzleAdapter(getDatabase(), {
      provider: 'pg',
      schema: { user, session, account, verification },
    }),
    // The demo has no passwords or social providers; see demoSignIn.
    emailAndPassword: { enabled: false },
    user: {
      additionalFields: {
        role: { type: 'string', required: true, defaultValue: 'patient', input: false },
        isDemo: { type: 'boolean', required: true, defaultValue: false, input: false },
      },
    },
    // Demo patients are deleted after 24 hours, so sessions never need to outlive that.
    session: { expiresIn: DAY_IN_SECONDS, updateAge: DAY_IN_SECONDS / 4 },
    // Better Auth would store the visitor's address and browser; nothing here needs them.
    databaseHooks: {
      session: {
        create: {
          before: async (newSession) => ({
            data: { ...newSession, ipAddress: null, userAgent: null },
          }),
        },
      },
    },
    telemetry: { enabled: false },
    // nextCookies must be last so cookies set in Server Actions reach the browser.
    plugins: [demoSignIn(), nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let instance: Auth | undefined;

/** Created on first use, so `next build` works without database or auth variables. */
export function getAuth(): Auth {
  instance ??= createAuth();
  return instance;
}
