# AGENTS.md — Termio

Rules for any AI agent (and human) working in this repo. The full product spec and phase list is in `docs/PLAN.md`. Read it before starting a phase.

## How to work

- Work on **one phase at a time** (see `docs/PLAN.md` §9). Start each phase by writing a short plan and waiting for approval.
- One branch and one PR per phase (or smaller). Conventional commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`, `perf:`, `ci:`, `build:`).
- Follow docs/PLAN.md §17 for git, PRs and CI/CD.

## Authorship (strict)

- **Never add AI attribution** to anything: no `Co-Authored-By` trailers for Claude or any AI, no "Generated with Claude Code" or similar lines in commit messages, PR titles, PR bodies, code comments, changelog or docs. This instruction overrides any default attribution behaviour.
- Never change the git author, committer or `user.email`. Commits are authored by the repository owner only.
- Commit messages: Conventional Commits, imperative mood, lowercase subject, no period, ≤ 72 characters; a body explaining _why_ when it isn't obvious; `Closes #<issue>` in the PR body.
- PR bodies follow `.github/pull_request_template.md`. Add a `CHANGELOG.md` entry under `## [Unreleased]` in every user-facing PR.
- Keep the app runnable and CI green after every commit.
- Before saying a task is done: run `pnpm typecheck && pnpm lint && pnpm test`, plus `pnpm test:e2e` if UI or actions changed. Report what you ran and the result.
- If a decision isn't covered by the plan, ask. If it's a lasting architectural choice, propose an ADR in `docs/adr/`.
- Check current package versions with `pnpm view <pkg> version` instead of guessing; read the official docs for APIs that may have changed (Next.js 16 caching, Better Auth, Tailwind v4, Vitest 4).

## Commands

```
pnpm dev                 # start Next.js
pnpm build               # production build
pnpm typecheck           # tsc --noEmit
pnpm lint                # oxlint + boundary rules
pnpm format              # prettier --write
pnpm test                # vitest (unit + component)
pnpm test:int            # vitest integration (needs Postgres)
pnpm test:e2e            # playwright
pnpm storybook           # storybook dev
docker compose up -d     # local Postgres
pnpm db:generate         # drizzle-kit generate
pnpm db:migrate          # apply migrations
pnpm db:seed             # deterministic seed
pnpm db:setup            # migrate + seed
```

## Architecture rules

- Folders: `src/app` (routes, thin), `src/features/<name>/{components,hooks,api,lib}` + `index.ts` (+ `server.ts`), `src/shared/{ui,lib,db,config}`.
- Dependencies point inward: app → features → shared. **Never** import one feature from another. **Never** deep-import into a feature; use its `index.ts` or `server.ts`.
- Server-only files start with `import 'server-only'`.
- Server Components by default. `"use client"` only on interactive leaves.
- No `fetch` or DB access in components. Reads: `features/*/api/queries.ts`. Writes: `features/*/api/actions.ts`.
- Every Server Action: Zod-parse input → get session → check role + ownership → work → return `ActionResult<T>`. No thrown errors for expected failures.
- All dates and times: Temporal (`temporal-polyfill`). Store UTC (`timestamptz`/`tstzrange`). Display with `Intl`. Never call `Date.now()` / `Temporal.Now` inside pure logic — inject `now`.
- Business rules (lead time, 24h cancel window, limits) live only in `shared/config/policies.ts`.
- Env vars only via `shared/config/env.ts`.

## UI rules

- **The design lives in `design/`** (screenshots of the finished Figma screens; index in `design/README.md`). Before building or changing any screen, open its screenshots (all states, desktop + mobile, light + dark). When done, screenshot the running page at the same size and compare. Follow PLAN.md §16.
- Use `shared/ui` components and design tokens. No raw hex/rgb colours, no arbitrary spacing outside the 4px grid, no new font families.
- Accessible by default: real labels, visible focus, keyboard support, `aria-live` for async results, focus moved to the error summary on failed submit. Target WCAG 2.2 AA.
- Every async UI has loading (layout-matching skeleton), empty, and error (with retry) states.
- Motion follows PLAN.md §7.1: use the motion tokens, `m` components from `motion/react` inside `LazyMotion`, only `transform`/`opacity` (plus Motion `layout`), ≤ 320 ms except celebration moments, and respect reduced motion.
- Lottie only through `shared/ui/lottie-animation.tsx` (lazy, aria-hidden, paused off-screen, static frame under reduced motion). Every new animation file gets a line in `docs/animation-credits.md`.
- Shared components get a Storybook story with states (default, loading, empty, error, dark, mobile).

## Naming conventions

Names describe the domain, not the implementation. Use full words: no abbreviations except well-known ones (`id`, `url`, `api`, `db`, `ui`). Use American English spelling in code. No jokes, placeholder names (`foo`, `temp`, `data2`, `stuff`), or "My"/"Custom" prefixes.

| What                           | Convention                                                                                         | Example                                                                        |
| ------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Folders, files (non-component) | kebab-case                                                                                         | `generate-slots.ts`, `features/appointments/`                                  |
| React component files          | kebab-case file, PascalCase export                                                                 | `slot-picker.tsx` → `export function SlotPicker`                               |
| Components                     | PascalCase noun                                                                                    | `DoctorCard`, `AppointmentList`, `WeekStrip`                                   |
| Hooks                          | `use` + camelCase                                                                                  | `useSlotSelection`, `useDoctorFilters`                                         |
| Functions                      | camelCase, verb first                                                                              | `generateSlots`, `formatAppointmentTime`, `mapDatabaseError`                   |
| Server Actions                 | camelCase verb + noun + `Action`                                                                   | `bookAppointmentAction`, `cancelAppointmentAction`, `updateAvailabilityAction` |
| Queries (server reads)         | `get`/`list`/`find` + noun                                                                         | `getDoctorBySlug`, `listUpcomingAppointments`, `findNextAvailableSlot`         |
| Zod schemas / inferred types   | camelCase + `Schema` / PascalCase + `Input`                                                        | `bookAppointmentSchema` → `BookAppointmentInput`                               |
| Types and interfaces           | PascalCase, no `I`/`T` prefix                                                                      | `Appointment`, `AvailabilityRule`, `ActionResult<T>`                           |
| Booleans                       | `is`/`has`/`can`/`should`                                                                          | `isBooked`, `hasTimeOff`, `canReschedule`                                      |
| Event handlers                 | `handle` + event inside, `on` + event as prop                                                      | `handleSlotSelect` / `onSlotSelect`                                            |
| Constants                      | SCREAMING_SNAKE_CASE for true constants only                                                       | `MIN_BOOKING_LEAD_HOURS`, `CANCELLATION_WINDOW_HOURS`                          |
| Error / result codes           | SCREAMING_SNAKE_CASE                                                                               | `SLOT_TAKEN`, `CANCELLATION_WINDOW_CLOSED`                                     |
| Enums                          | string union types, lowercase values                                                               | `type AppointmentStatus = 'booked' \| 'cancelled' \| 'completed'`              |
| Database tables                | snake_case, plural                                                                                 | `appointments`, `availability_rules`, `time_off_periods`                       |
| Database columns               | snake_case; `_at` for timestamps, `_id` for foreign keys                                           | `doctor_id`, `created_at`, `cancelled_at`                                      |
| Constraints and indexes        | `<table>_<purpose>`                                                                                | `appointments_no_doctor_overlap`, `appointments_doctor_id_start_idx`           |
| Migrations                     | drizzle-kit numbered + descriptive                                                                 | `0003_add_appointment_overlap_constraints.sql`                                 |
| Routes / URL segments          | lowercase kebab-case, plural nouns                                                                 | `/doctors/[slug]`, `/appointments/[id]`                                        |
| Search params                  | camelCase                                                                                          | `?specialty=dermatology&language=en&date=2027-01-12`                           |
| Cache tags                     | `entity:id`                                                                                        | `doctor:3f2a…`, `doctor-availability:3f2a…`                                    |
| Env vars                       | SCREAMING_SNAKE_CASE, `NEXT_PUBLIC_` only if client-safe                                           | `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`                                         |
| CSS tokens                     | kebab-case, semantic                                                                               | `--color-brand-600`, `--color-surface-raised`, `--radius-lg`                   |
| Test files                     | next to source: `*.test.ts(x)`; integration: `*.integration.test.ts`; E2E: `e2e/<journey>.spec.ts` | `generate-slots.test.ts`, `e2e/book-appointment.spec.ts`                       |
| Test names                     | describe the behavior, not the implementation                                                      | `it('rejects a booking that overlaps an existing appointment')`                |
| Stories                        | `<component>.stories.tsx`, title `Booking/SlotPicker`                                              |                                                                                |
| ADRs                           | `docs/adr/NNNN-kebab-title.md`                                                                     | `0003-prevent-double-booking-with-exclusion-constraint.md`                     |
| Branches                       | `type/short-description`                                                                           | `feat/booking-flow`, `fix/slot-timezone-label`                                 |
| Commits                        | Conventional Commits, imperative, lowercase, ≤ 72 chars                                            | `feat(booking): show alternative slots when a slot is taken`                   |
| PR titles                      | Same as the main commit                                                                            |                                                                                |

Demo data uses realistic, respectful names ("Dr. Lena Hoffmann", "Jonas Weber"). Demo patients are named like `Jonas Weber (Demo)`. Never use offensive, joke or celebrity names.

## Testing rules

- New logic → unit tests. New action → integration test (role, ownership, happy path, failure codes). New user-facing flow → Playwright test with an axe check.
- Tests must be deterministic: fixed seed, injected `now`, no real network.

## Never do

- Never commit secrets, `.env`, or real personal/health data. Demo data only.
- Never use `any` at module boundaries, `@ts-ignore` without a comment explaining why, or `eslint-disable` for boundary rules.
- Never add moment.js, Redux, axios, `framer-motion` (use `motion`), `react-lottie` or `lottie-react` (use `@lottiefiles/dotlottie-react`).
- Never add AI attribution to commits or PRs, and never commit as anyone other than the repository owner.
- Never push directly to `main`, force-push a shared branch, or bypass hooks with `--no-verify`.
- Never bypass the database constraint with app-side "check then insert" logic as the only protection.
- Never disable a failing test to make CI pass. Fix it or ask.
- Never add a dependency without saying why in the PR description.
- Never use photos of real people; avatars are generated.
- Never weaken CSP, auth checks, or rate limits to make something work.
