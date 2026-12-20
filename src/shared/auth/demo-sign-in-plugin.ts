import 'server-only';
import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { DEMO_DOCTOR_USER_ID, DEMO_EMAIL_DOMAIN } from '@/shared/db/demo-accounts';
import { createDemoPatientName } from './demo-patient-name';

/**
 * Password-free demo sign-in (ADR 0007). Both endpoints are server-only: they are callable
 * through `auth.api` from Server Actions and are never exposed as HTTP routes.
 */
export function demoSignIn() {
  return {
    id: 'demo-sign-in',
    endpoints: {
      /** Creates a fresh fictional patient for this visitor and signs them in. */
      signInDemoPatient: createAuthEndpoint.serverOnly({ method: 'POST' }, async (context) => {
        const user = await context.context.internalAdapter.createUser(
          {
            name: createDemoPatientName(),
            email: `patient-${crypto.randomUUID()}@${DEMO_EMAIL_DOMAIN}`,
            emailVerified: false,
            role: 'patient',
            isDemo: true,
          },
          { method: 'demo' },
        );
        const session = await context.context.internalAdapter.createSession(user.id);
        await setSessionCookie(context, { session, user });
        return context.json({ userId: user.id });
      }),

      /** Signs in to the shared demo doctor account created by the seed. */
      signInDemoDoctor: createAuthEndpoint.serverOnly({ method: 'POST' }, async (context) => {
        const user = await context.context.internalAdapter.findUserById(DEMO_DOCTOR_USER_ID);
        if (!user) {
          throw new APIError('NOT_FOUND', {
            message: 'The demo doctor account does not exist. Run pnpm db:seed.',
          });
        }
        const session = await context.context.internalAdapter.createSession(user.id);
        await setSessionCookie(context, { session, user });
        return context.json({ userId: user.id });
      }),
    },
  } satisfies BetterAuthPlugin;
}
