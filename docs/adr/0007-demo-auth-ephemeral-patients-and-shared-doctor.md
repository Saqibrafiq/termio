# 0007: Demo authentication with ephemeral patients and a shared demo doctor

- Status: accepted
- Date: 2026-12-19

## Context

Termio is a portfolio demo. A reviewer should see it working within seconds, with no sign-up and no password. Visitors must not see each other's bookings, and the app still needs real sessions and role checks, because those are part of what is being shown.

## Decision

- **Better Auth** (Drizzle adapter, Postgres) manages sessions. Its `user` table has two extra fields, `role` (`patient` | `doctor`) and `is_demo`, which clients cannot set.
- A small Better Auth plugin, `demoSignIn`, adds two endpoints declared with `createAuthEndpoint.serverOnly`. They are callable through `auth.api` from Server Actions but are never registered as HTTP routes:
  - `signInDemoPatient` creates a new fictional patient (for example "Jonas Weber (Demo)", with an address on the reserved `.invalid` domain) and signs them in. Each visitor gets their own patient. A visitor who is already a demo patient keeps theirs.
  - `signInDemoDoctor` signs in to the shared demo doctor account that the seed creates (Dr. Lena Hoffmann).
- Email/password sign-in and social providers are off. The only secret is `BETTER_AUTH_SECRET`, which signs session cookies. Sessions last 24 hours.
- `proxy.ts` only redirects visitors without a session cookie away from protected routes. Real checks happen in pages (`requireRole`) and in every Server Action (session, role and ownership).
- A nightly job deletes demo patients older than 24 hours, with their appointments and sessions, and re-seeds the demo doctor's week. Added in Phase 7: `GET /api/cron/reset-demo` (`src/shared/db/reset-demo.ts`), called at 02:00 UTC by the `reset-demo` GitHub Actions workflow. It runs from GitHub Actions like the hourly reminders, since Vercel's free plan runs crons only once a day and one scheduler is simpler. It leaves patients from the last 24 hours and their bookings alone, and also moves the other doctors' time off forward and deletes old rate-limit windows, outbox emails and expired sessions.

## Alternatives

- **Better Auth anonymous plugin:** close, but it names users "Anonymous" unless configured, adds an `is_anonymous` field we don't need, and exposes an HTTP endpoint anyone can call.
- **Shared demo patient:** simpler, but visitors would see and cancel each other's bookings.
- **Doctor sign-in with a password from an environment variable:** adds a second secret and the whole password flow, only to hide a button anyone may press.
- **Hand-written session cookies:** fewer dependencies, but re-implements session security that Better Auth already tests.

## Consequences

- No passwords exist, so there is nothing to leak, reset or brute-force. The trade-off is that anyone can become the demo doctor, which is intended. Changes the demo doctor makes are reset nightly.
- Each patient login creates a database row. Demo logins are rate-limited in Phase 7, and the nightly reset keeps the table small.
- Adding real accounts later means enabling a Better Auth sign-in method; roles and guards stay the same.
