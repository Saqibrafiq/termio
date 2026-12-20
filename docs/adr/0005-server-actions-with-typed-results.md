# 0005: Server Actions with typed results

- Status: accepted
- Date: 2026-12-20

## Context

Patients book, reschedule and cancel; doctors change their hours and cancel with a reason. Every write must check the input, the session, the role and ownership, and most writes have expected failures the UI must explain: the time was just taken, the patient is busy then, the 24-hour window has closed, the patient already holds 3 appointments. The app is one Next.js codebase with no other API clients.

## Decision

Writes are React Server Actions in `features/<name>/api/actions.ts`, used by forms through `useActionState`. Each action follows the same steps: Zod-parse the input → read the session → check role and ownership → do the work → return `ActionResult<T>`:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ActionErrorCode; message: string; fieldErrors?: Record<string, string[]> };
```

- Expected failures are returned with a code, never thrown. Thrown errors mean bugs and reach the error boundaries and Sentry.
- A code may carry extra data where the UI needs it: `SLOT_TAKEN` comes with the next 3 free times.
- Results cross to the client, so they hold plain values (ISO strings, not `Temporal` objects).
- The action itself stays thin: it reads the session and the clock and calls a core function (for booking, `bookAppointment({ input, user, now })`). Integration tests call the core against a real Postgres with any user and any `now`, without a request.
- The database decides races. The core checks what it can first (the time is offered, the lead time and horizon, the limit), then inserts and maps Postgres `23P01` to `SLOT_TAKEN` or `PATIENT_ALREADY_BOOKED`. Two simultaneous inserts can deadlock across the doctor and patient constraints (`40P01`); Postgres aborts one, nothing is written, and the insert is retried, after which it fails cleanly with `23P01`.

### Where the shared parts live

Every feature's actions need the session, and booking needs slot generation, which the availability feature also uses. Features may not import each other (ADR 0006), so these moved to `shared/`:

- `shared/auth/`: the Better Auth instance, the demo sign-in plugin, `SessionUser` and `getSessionUser` / `requireRole`. The auth feature keeps the login UI and the demo login actions, and re-exports the session helpers for `app/`.
- `shared/lib/generate-slots.ts` (pure) and `shared/db/load-availability.ts` (server-only).

## Alternatives

- **Route handlers (REST):** a second contract to keep in sync with the UI, plus manual CSRF and serialization work, for no extra client.
- **tRPC:** typed end to end, but another layer and dependency; Server Actions already give typed calls and progressive enhancement for forms.
- **Throwing errors for expected failures:** error messages are hidden in production builds and boundaries replace the form, so the UI could not show alternatives or field errors.
- **Composing session and slots in `app/`:** keeps `shared/` smaller but moves business rules into route files, against "routes stay thin".

## Consequences

- Every action has the same shape, which makes reviews and tests predictable.
- The UI handles a closed set of codes; adding one means updating `ActionErrorCode` and its messages.
- Auth is now shared infrastructure like the database; features read the session from `shared/auth` instead of from the auth feature.
- The upcoming-appointment limit is checked before the insert, so two simultaneous bookings by the same patient could exceed it by one. It only keeps the demo tidy, so this is accepted; overlaps stay impossible.
