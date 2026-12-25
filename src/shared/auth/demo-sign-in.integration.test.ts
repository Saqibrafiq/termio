import { eq } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { DEMO_DOCTOR_EMAIL, DEMO_DOCTOR_USER_ID } from '@/shared/db/demo-accounts';
import { session, user } from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import { getAuth } from './auth';
import { toSessionUser } from './session-user';

const { database, close } = createTestDatabase({ maxConnections: 2 });

/** Turns the Set-Cookie headers of a sign-in into a Cookie header for the next request. */
function cookieHeaderFrom(headers: Headers): string {
  return headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
}

async function getSignedInUser(headers: Headers) {
  const result = await getAuth().api.getSession({
    headers: new Headers({ cookie: cookieHeaderFrom(headers) }),
  });
  return toSessionUser(result?.user);
}

beforeEach(async () => {
  await resetTestDatabase(database);
});

afterAll(async () => {
  await close();
});

describe('demo patient sign-in', () => {
  it('creates a new fictional patient and signs them in', async () => {
    const { headers } = await getAuth().api.signInDemoPatient({
      headers: new Headers(),
      returnHeaders: true,
    });

    const signedIn = await getSignedInUser(headers);
    expect(signedIn).toMatchObject({ role: 'patient', isDemo: true });
    expect(signedIn?.name).toMatch(/^\S+ \S+ \(Demo\)$/);
  });

  it('does not store the address or browser of the visitor', async () => {
    await getAuth().api.signInDemoPatient({
      headers: new Headers({ 'x-forwarded-for': '203.0.113.7', 'user-agent': 'Test Browser' }),
    });
    const sessions = await database.select().from(session);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]).toMatchObject({ ipAddress: null, userAgent: null });
  });

  it('gives every visitor their own patient', async () => {
    await getAuth().api.signInDemoPatient({ headers: new Headers() });
    await getAuth().api.signInDemoPatient({ headers: new Headers() });
    const patients = await database.select().from(user).where(eq(user.role, 'patient'));
    expect(patients).toHaveLength(2);
    expect(patients.every((patient) => patient.email.endsWith('@demo.termio.invalid'))).toBe(true);
  });
});

describe('demo doctor sign-in', () => {
  it('fails with NOT_FOUND when the demo doctor has not been seeded', async () => {
    await expect(getAuth().api.signInDemoDoctor({ headers: new Headers() })).rejects.toMatchObject({
      status: 'NOT_FOUND',
    });
  });

  it('signs in to the shared demo doctor account', async () => {
    await database.insert(user).values({
      id: DEMO_DOCTOR_USER_ID,
      name: 'Dr. Lena Hoffmann',
      email: DEMO_DOCTOR_EMAIL,
      role: 'doctor',
      isDemo: true,
    });

    const { headers } = await getAuth().api.signInDemoDoctor({
      headers: new Headers(),
      returnHeaders: true,
    });

    expect(await getSignedInUser(headers)).toEqual({
      id: DEMO_DOCTOR_USER_ID,
      name: 'Dr. Lena Hoffmann',
      role: 'doctor',
      isDemo: true,
    });
  });
});

describe('sign out', () => {
  it('deletes the session so the cookie no longer signs anyone in', async () => {
    const { headers } = await getAuth().api.signInDemoPatient({
      headers: new Headers(),
      returnHeaders: true,
    });
    const cookie = new Headers({ cookie: cookieHeaderFrom(headers) });

    await getAuth().api.signOut({ headers: cookie });

    expect(await database.select().from(session)).toHaveLength(0);
    expect(await getAuth().api.getSession({ headers: cookie })).toBeNull();
  });
});

describe('the auth http routes', () => {
  it('do not expose the demo sign-in endpoints', async () => {
    const response = await getAuth().handler(
      new Request('http://localhost:3000/api/auth/sign-in-demo-patient', { method: 'POST' }),
    );
    expect(response.status).toBe(404);
  });
});
