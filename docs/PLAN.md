# Termio — Build Plan

> Working name **Termio** ("Termin" = appointment in German). If you pick another name, find-and-replace `Termio` / `termio` across this file and AGENTS.md.
>
> This plan rebuilds the 2021 take-home project `Doctor-Appointments` into a portfolio-grade product. It is written for an AI coding agent (Claude Code in VS Code) and for the human reviewing its work. Build **one phase per session, one PR per phase**. Do not start a phase until the previous one is merged and CI is green.

---

## 0. The product in one sentence

**Termio lets patients find a doctor and book, reschedule or cancel a real time slot in under a minute — and makes double-booking impossible.**

### Who uses it
| Role | Main jobs |
|---|---|
| Patient | Find a doctor by specialty, language and date → pick a free slot → book → reschedule/cancel → add to calendar |
| Doctor | Set weekly availability and time off → see today's / this week's schedule → cancel with a reason |
| Recruiter / reviewer | Click "Try as patient" or "Try as doctor" on the landing page, no sign-up, and see it all work in 30 seconds |

### What makes it impressive (the "hard parts")
1. **Conflict-free booking** — enforced by a Postgres exclusion constraint, not just UI checks. Two people clicking the same slot at the same moment: one wins, the other sees "Just taken" + the next 3 free slots.
2. **Timezone- and DST-correct slots** — availability rules stored in the doctor's local time, appointments stored as UTC ranges, all math with Temporal. Unit tests cover the DST switches.
3. **Search with URL state and streaming** — filters live in the URL (shareable, back-button safe), results stream in with Suspense.
4. **Two roles, one codebase** — patient and doctor portals with role checks on every Server Action.
5. **Instant-feeling actions** — optimistic reschedule/cancel with rollback on error, view transitions, .ics calendar export, reminder emails.

### Non-goals (say so in the README)
- Not a real medical product. All doctors and patients are fictional. No health data is collected; the "reason for visit" field is short and labelled "Don't enter health information".
- No payments, no video consultations, no insurance verification.

---

## 1. Tech stack (use the latest stable versions — check with `pnpm view <pkg> version`)

| Area | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16** (App Router, Turbopack, `cacheComponents: true`) | `proxy.ts` (not `middleware.ts`) for redirects only — real auth checks live in pages and actions |
| React | **React 19.x** with **React Compiler** on | No manual `useMemo`/`useCallback` unless measured |
| Language | **TypeScript strict** (latest stable; TS 7 if stable) | `noUncheckedIndexedAccess`, no `any` at module boundaries |
| Package manager | **pnpm** (latest) | `minimumReleaseAge` set, lifecycle scripts blocked except an allow-list |
| Lint / format | **Oxlint** (+ ESLint only for rules Oxlint lacks, e.g. import boundaries, React Compiler rules) and **Prettier** or Oxfmt | Run on pre-commit (lefthook or husky + lint-staged) |
| Styling | **Tailwind CSS v4** with tokens in `@theme` | Tokens in `oklch()`; light + dark |
| Components | **shadcn/ui on Base UI or Radix**, heavily customised | Must NOT look like a default shadcn demo (see §7) |
| Icons | **Lucide**, one stroke width (1.75) | |
| Motion | React `<ViewTransition>` for route/state changes, **Motion** (`motion/react`, formerly Framer Motion) for component animation | `LazyMotion` + `m` components to keep bundles small; `MotionConfig reducedMotion="user"` |
| Illustrated animation | **dotLottie** (`@lottiefiles/dotlottie-react`, `.lottie` files) | Lazy-loaded, themed light/dark, see §7.1 |
| Toasts | **Sonner** | |
| Database | **Postgres** (Neon in prod, Docker locally) | Needs `btree_gist` extension |
| ORM | **Drizzle ORM + drizzle-kit** | Exclusion constraint added in a custom SQL migration |
| Auth | **Better Auth** (Drizzle adapter) | Roles: `patient`, `doctor`. Demo login only (see §5) |
| Validation | **Zod** | Every Server Action input and every external data source |
| Dates | **Temporal** via `temporal-polyfill` | No moment, no date-fns for core logic. `Intl.DateTimeFormat` for display |
| URL state | **nuqs** | Search filters |
| Email | **Resend** + **React Email** (optional by env flag) | Without a key, emails go to a demo "Outbox" page |
| Cron | **Vercel Cron** → route handlers protected by `CRON_SECRET` | Reminders + nightly demo reset |
| Unit / component tests | **Vitest 4** (+ Browser Mode for components), Testing Library | |
| E2E | **Playwright** + `@axe-core/playwright` | |
| Component docs | **Storybook** (Next.js/Vite framework) + a11y + interaction tests | |
| Monitoring | **Sentry** (errors + source maps), Vercel Speed Insights (Core Web Vitals RUM) | |
| CI | **GitHub Actions** (actions pinned by commit SHA) | Type-check, lint, unit, e2e, Lighthouse CI, bundle size |
| Hosting | **Vercel** + **Neon** | Custom domain if possible |
| i18n (stretch) | **next-intl**, English + German | Strong signal for German employers |

---

## 2. Architecture

### Rule
Code depends inward only: `app/` uses `features/`, features use `shared/`. Nothing in `shared/` imports from a feature. No feature imports another feature directly — compose them in `app/`, or move the shared part to `shared/`. Every feature exposes exactly one public file: `index.ts` (client-safe exports) and, if needed, `server.ts` (server-only exports, starts with `import 'server-only'`).

### Folder structure
```
src/
  app/
    (marketing)/
      page.tsx                     landing
    (app)/
      layout.tsx                   app shell: header, nav, user menu
      doctors/
        page.tsx                   search + filters (RSC, streams results)
        [slug]/
          page.tsx                 doctor profile + availability
      book/[slug]/page.tsx         full-page booking (direct link / refresh)
      @modal/(.)book/[slug]/page.tsx  booking as modal when navigated from profile (intercepting route)
      appointments/
        page.tsx                   patient: upcoming / past
        [id]/page.tsx              detail: reschedule / cancel
        [id]/ics/route.ts          .ics download
      doctor/
        page.tsx                   doctor: today + week schedule
        availability/page.tsx      weekly rules + time off editor
    login/page.tsx                 demo login (patient / doctor)
    demo/outbox/page.tsx           emails "sent" when Resend is off
    api/
      auth/[...all]/route.ts       Better Auth handler
      cron/reminders/route.ts
      cron/reset-demo/route.ts
    not-found.tsx
    error.tsx
    global-error.tsx
    layout.tsx
  features/
    doctors/        search, filters, doctor card, profile
      components/ hooks/ api/ lib/ index.ts server.ts
    availability/   slot generation, rules editor, time off
    booking/        slot picker, booking form, book action
    appointments/   list, detail, reschedule, cancel, ics
    schedule/       doctor day/week views
    auth/           demo login, session helpers, role guards
    notifications/  email templates, outbox, reminders
  shared/
    ui/             design-system components (customised shadcn), tokens
    lib/            temporal helpers, formatters (Intl), result type, cn()
    db/             drizzle client, schema, migrations, seed
    config/         env (validated with Zod), constants, policies
  proxy.ts
docs/
  adr/
  baseline-2021.md
  case-study.md
  images/
e2e/
.storybook/
```

### Import boundaries (enforce in lint, fail CI)
- `features/*` may import from `shared/*` only.
- Outside a feature, only `features/<name>` (→ `index.ts`) or `features/<name>/server` may be imported — no deep paths.
- `shared/*` must not import from `features/*` or `app/*`.
- Files under `api/` and `server.ts` must start with `import 'server-only'`.
- Use `eslint-plugin-boundaries` (or `eslint-plugin-import` `no-restricted-paths`) — whichever works with the chosen lint setup. Add a deliberately bad import in a test branch once to prove CI catches it.

### Rendering per route
| Route | Strategy |
|---|---|
| `/` | Static |
| `/doctors` | Static shell + streamed results (`<Suspense>`), filters are a small client leaf |
| `/doctors/[slug]` | Cached profile (`"use cache"` + `cacheTag('doctor:<id>')`), availability streamed and dynamic |
| `/book/*`, `/appointments/*`, `/doctor/*` | Dynamic, auth-required |
| `/api/cron/*` | Route handlers, secret-protected |

Use `"use client"` only for interactive leaves (filter bar, slot picker, forms, menus). After mutations, use `updateTag` / `revalidateTag` / `refresh` as appropriate for Next 16.

### Data access rules
- No `fetch` or DB calls inside components. Reads go through `features/<x>/api/queries.ts` (server-only), writes through `features/<x>/api/actions.ts` (Server Actions).
- Every Server Action: `"use server"` → parse input with Zod → get session → check role + ownership → do work → return a typed result:
  ```ts
  type ActionResult<T> =
    | { ok: true; data: T }
    | { ok: false; code: 'VALIDATION' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'SLOT_TAKEN' | 'CANCELLATION_WINDOW_CLOSED' | 'UNKNOWN'; message: string; fieldErrors?: Record<string, string[]> };
  ```
- Never throw to the client for expected failures. Throw only for bugs (caught by error boundaries + Sentry).
- Env vars validated at startup in `shared/config/env.ts`. Only `NEXT_PUBLIC_*` values may reach the client.

---

## 3. Data model

All timestamps are `timestamptz` in UTC. Weekly rules are stored as local wall-clock times plus the doctor's IANA timezone.

```
specialties
  id uuid pk, slug text unique, name text

doctors
  id uuid pk
  user_id → user.id unique
  slug text unique
  display_name text            -- "Dr. Lena Hoffmann"
  specialty_id → specialties.id
  bio text
  languages text[]             -- ['de','en','tr']
  city text
  address text
  insurance text[]             -- ['statutory','private']  (GKV / PKV)
  slot_minutes int default 20
  timezone text default 'Europe/Berlin'
  avatar_seed text             -- generated avatar, never a real photo
  practice_name text           -- "Praxis Hoffmann" (from the design)
  practice_phone text          -- fictional; shown when changes are locked (< 24h)
  access_note text null        -- "2nd floor, lift available · 4 min walk from Erlangen Hbf"
  focus_tags text[]            -- ['Check-ups','Vaccinations',...]
  accepting_new_patients boolean default true
  created_at timestamptz

availability_rules
  id uuid pk
  doctor_id → doctors.id
  weekday int check 1..7       -- ISO weekday, 1 = Monday
  start_local time             -- 08:00
  end_local time               -- 12:00
  valid_from date, valid_until date null

time_off_periods
  id uuid pk
  doctor_id → doctors.id
  period tstzrange not null
  reason text null

appointments
  id uuid pk
  doctor_id → doctors.id
  patient_id → user.id
  period tstzrange not null
  status enum('booked','cancelled','completed') default 'booked'
  reason text check (char_length(reason) <= 140)
  cancelled_by enum('patient','doctor') null
  cancel_reason text null
  version int default 1        -- optimistic concurrency for reschedule
  created_at, updated_at timestamptz

outbox_emails                  -- demo mode email log
  id, to, subject, html, kind ('confirmation'|'reschedule'|'cancel'|'reminder'), sent_at, appointment_id
```
Plus Better Auth's tables (`user`, `session`, `account`, `verification`) with an added `role` column (`patient` | `doctor`) and `is_demo boolean`.

### The key constraint (custom SQL migration)
```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE appointments
  ADD CONSTRAINT appointments_no_doctor_overlap
  EXCLUDE USING gist (doctor_id WITH =, period WITH &&)
  WHERE (status = 'booked');

ALTER TABLE appointments
  ADD CONSTRAINT appointments_no_patient_overlap
  EXCLUDE USING gist (patient_id WITH =, period WITH &&)
  WHERE (status = 'booked');
```
- Create with `drizzle-kit generate --custom` so it lives in version control.
- In the book/reschedule actions, catch Postgres error `23P01` (exclusion_violation) and map it to `SLOT_TAKEN`.
- Index: `appointments (doctor_id, lower(period))` and `appointments (patient_id, lower(period))`.

### Policies (`shared/config/policies.ts`, one place, unit-tested)
- Earliest bookable slot: now + 2 hours.
- Latest bookable slot: today + 60 days.
- Patients can cancel/reschedule until 24 hours before start (`CANCELLATION_WINDOW_CLOSED` after that). Doctors can cancel any time, with a reason.
- Max 3 upcoming appointments per patient (prevents demo spam).

### Seed (`pnpm db:seed`)
- 11 specialties (General practice, Dentistry, Dermatology, Ophthalmology, Paediatrics, Gynaecology, Orthopaedics, Cardiology, ENT, Psychotherapy, Neurology). Neurology added to match the design.
- 36 fictional doctors across Erlangen, Nuremberg and Munich (matches the design); mixed languages (de, en, tr, ar, ru, pl, uk); varied weekly hours, some with lunch breaks, some with half days, a few with time off next week.
- Deterministic (seeded random) so screenshots and tests are stable.
- 1 demo doctor account ("Dr. Lena Hoffmann", GP, Erlangen) with a pre-filled week of appointments from fictional patients.

---

## 4. Slot generation (the most important pure function)

`features/availability/lib/generate-slots.ts`

```ts
generateSlots({
  rules, timeOff, booked,           // from DB
  doctorTimeZone: 'Europe/Berlin',
  slotMinutes: 20,
  from: Temporal.Instant, to: Temporal.Instant,
  now: Temporal.Instant,            // injected — never read the clock inside
}): Array<{ start: Temporal.Instant; end: Temporal.Instant }>
```
Steps: for each local date in range → find matching rules → build `ZonedDateTime` start/end in the doctor's zone → cut into `slotMinutes` slots → drop slots that overlap time off or booked appointments → drop slots before `now + 2h` or after `now + 60d` → return sorted instants.

Display in the **patient's** timezone (browser), but label with the doctor's zone if they differ ("10:20 (Berlin time)").

### Required unit tests (Vitest)
- Normal weekday, lunch break gap, rule with `valid_until` in the past.
- Slot partially overlapping a booked appointment is removed.
- Time off spanning several days.
- **DST spring forward**: Sunday 28 March 2027 in Europe/Berlin (02:00 → 03:00). A rule 01:00–04:00 must yield no slots in the missing hour and no duplicates.
- **DST fall back**: Sunday 31 October 2027 (03:00 → 02:00). A rule 01:00–04:00 must not create duplicate or overlapping instants.
- Lead time and horizon limits.
- Property-style test: no two returned slots overlap; every slot is inside a rule.

Also: `nextAvailableSlot(doctorId)` for search cards — compute server-side for the visible page only.

---

## 5. Auth and the demo experience

- `/login` shows two big cards: **Try as patient** and **Try as doctor**. No passwords visible to the user.
- **Try as patient** → server action creates a fresh ephemeral patient user (`is_demo = true`, a realistic generated name with a demo suffix, e.g. "Jonas Weber (Demo)"), signs them in, redirects to `/doctors`. Each visitor gets an isolated patient, so visitors don't see each other's bookings.
- **Try as doctor** → signs into the shared demo doctor account → `/doctor`.
- Nightly cron `/api/cron/reset-demo`: deletes demo patients older than 24h and their appointments, re-seeds the demo doctor's week.
- A slim, dismissible banner on every app page: "Demo with fictional doctors and data. Resets nightly."
- Role guards: `requireRole('patient')` / `requireRole('doctor')` helpers in `features/auth/server.ts`, used in every protected page and action. `proxy.ts` only does the cheap redirect for logged-out users.

---

## 6. Features in detail (with acceptance criteria)

### 6.1 Doctor search — `/doctors`
- Filters: free text (name), specialty (select), language (multi), insurance (statutory/private), city, "available on" date, "available this week" toggle. All in the URL via nuqs (`?specialty=dermatology&lang=en,tr&date=2027-01-12`).
- Results: cards with avatar, name, specialty, city, languages as small flags/labels, and **"Next free: Tue 12 Jan, 10:20"**. Pagination or "Load more" (12 per page).
- Sort: next available (default), name.
- Results stream inside `<Suspense>` with a skeleton that matches the card layout exactly (CLS ≈ 0).
- Empty state: friendly illustration, "No doctors match these filters", buttons to remove the most restrictive filter.
- ✅ Changing a filter updates the URL, back button restores previous results, a shared URL shows the same results.
- ✅ Keyboard: all filters reachable and operable; result count announced via `aria-live="polite"`.

### 6.2 Doctor profile — `/doctors/[slug]`
- Header: avatar, name, specialty, address, languages, insurance, short bio.
- Availability panel: **week strip** (7 days, arrows for next/prev week) + **time chips** for the selected day. Days with no slots are visibly disabled.
- View transition from search card to profile (avatar + name morph).
- Choosing a slot opens the booking modal (intercepting route); a direct link/refresh shows the full page.

### 6.3 Slot picker (signature component — goes in Storybook)
- Semantics: day strip = `radiogroup`, time chips = `radiogroup`, roving tabindex, arrow keys move, Home/End jump, Enter/Space selects.
- Each chip has an accessible name like "Tuesday 12 January, 10:20 to 10:40".
- Loading state per week (skeleton chips), error state with retry.
- Stories: default, no slots this week, mostly booked, loading, error, dark mode, mobile.

### 6.4 Booking — modal / `/book/[slug]`
- Form: selected slot (editable), reason for visit (optional, max 140 chars, hint "Don't enter health information"), confirm checkbox for cancellation policy.
- Built with a React 19 Action + `useActionState` + Zod; inline field errors and an error summary at the top that receives focus on failure.
- On `SLOT_TAKEN`: the slot chip animates to "taken", an `aria-live` message says "That time was just booked by someone else", and the next 3 free slots appear as one-click alternatives.
- On success: confirmation view with date/time, doctor, address, **Add to calendar (.ics)**, "View my appointments". Email sent (or written to the outbox).
- ✅ Two Playwright browser contexts booking the same slot at once → exactly one success, one `SLOT_TAKEN`.

### 6.5 Patient appointments — `/appointments`
- Tabs: Upcoming / Past / Cancelled. Upcoming sorted soonest first, with a "Today" / "Tomorrow" label.
- Each card: doctor, date/time, address, status, actions.
- **Cancel**: confirm dialog → optimistic removal (`useOptimistic`) → Sonner toast with result; rollback with an error toast if the action fails.
- **Reschedule**: opens the slot picker for the same doctor; optimistic move; uses `version` for concurrency (if the row changed meanwhile, show a clear message and refresh).
- Within 24h of start: cancel/reschedule disabled with an explanation ("Less than 24 hours left — please call the practice").
- `.ics` download per appointment (`/appointments/[id]/ics`, `text/calendar`, valid RFC 5545 with `UID`, `DTSTAMP`, `DTSTART`/`DTEND` in UTC, `LOCATION`, a `VALARM` 1h before). Unit-test the generator.
- Empty state: "No upcoming appointments" + "Find a doctor" button.

### 6.6 Doctor portal — `/doctor`
- **Today**: timeline of today's appointments (time, patient demo name, reason), "now" line, next-up highlight.
- **Week**: 7-column grid (agenda list on mobile). Click an appointment → side sheet with details and "Cancel with reason" (patient gets an email).
- **Availability** (`/doctor/availability`): weekly rules editor (add/remove time ranges per weekday, validation: no overlaps, end after start), slot length select, time off (date range picker + reason). Saving shows a preview: "This removes 6 future free slots. 2 booked appointments fall inside this time off — they will not be cancelled automatically." (list them with a link).
- ✅ Adding time off immediately removes those slots from the public profile (cache tag invalidated).
- The "Patients" item in the design's sidebar is out of scope for v2: leave it out of the navigation.

### 6.7 Notifications
- React Email templates: confirmation, rescheduled, cancelled (by patient / by doctor), reminder (24h before).
- `RESEND_API_KEY` set → send for real (only to the address on the account; demo users have fake addresses so in practice demo mode always uses the outbox). Otherwise write to `outbox_emails`, viewable at `/demo/outbox` (shows rendered HTML).
- Reminder cron (hourly): finds appointments starting in 23–24h without a reminder sent, sends one, marks it (`reminder_sent_at` column on appointments).

### 6.8 Landing page — `/`
- Hero: one sentence ("Book a doctor in under a minute. No phone queues, no double-booking."), two buttons: **Try as patient** / **Try as doctor**.
- Copy must describe the real mechanism: "a Postgres exclusion constraint" (the design's "unique slot constraint … one transaction" wording is replaced).
- Below: 3-step "How it works", a real screenshot/loop of the slot picker, a short "How it's built" section linking to the GitHub repo and case study (this page is also your portfolio pitch).
- Lighthouse 95+ on all four categories.

### 6.9 Global
- Header with logo, nav (Find a doctor / My appointments or Schedule), theme toggle (system/light/dark), user menu (role badge, sign out).
- ⌘K command palette (stretch): jump to a doctor, to appointments, toggle theme.
- Designed `not-found.tsx` and `error.tsx` (friendly copy + retry), per-section error and Suspense boundaries.
- Skip link, visible focus rings everywhere, `lang` attribute correct.

---

## 7. Design direction

**Direction: calm, warm, trustworthy — "a good private practice", not "a SaaS template".** Generous white space, one primary action per screen, soft surfaces, serif headings for warmth, sans body for clarity.

Collect 5–10 references first (Doctolib, Linear, Stripe, Cal.com booking pages, Mobbin healthcare flows) and design the 4 key screens (search, profile + slot picker, booking confirmation, doctor week) in Figma **before** coding phase 3 (done: exported to `design/`, see §16).

### Tokens (starting values — verify contrast with a script, adjust lightness until text pairs pass 4.5:1)
```css
@theme {
  /* Brand: deep evergreen. Accent: warm amber. Neutrals tinted toward the brand hue. */
  --color-brand-50:  oklch(0.97 0.02 165);
  --color-brand-100: oklch(0.93 0.04 165);
  --color-brand-500: oklch(0.58 0.10 165);
  --color-brand-600: oklch(0.50 0.10 165);   /* primary buttons */
  --color-brand-700: oklch(0.43 0.09 165);   /* text links on light bg */
  --color-accent-400: oklch(0.80 0.14 70);   /* highlights, "next free" badge */
  --color-accent-600: oklch(0.62 0.15 55);

  --color-surface:   oklch(0.985 0.004 165);
  --color-surface-2: oklch(0.965 0.006 165);
  --color-border:    oklch(0.90 0.008 165);
  --color-muted-fg:  oklch(0.50 0.015 165);
  --color-fg:        oklch(0.22 0.02 165);

  --color-success: oklch(0.60 0.13 150);
  --color-warning: oklch(0.75 0.15 75);
  --color-danger:  oklch(0.58 0.19 25);

  --font-display: "Instrument Serif", ui-serif, Georgia, serif;
  --font-sans: "Manrope", ui-sans-serif, system-ui, sans-serif;

  --radius-sm: 0.5rem; --radius-md: 0.875rem; --radius-lg: 1.25rem; --radius-full: 9999px;
  --shadow-soft: 0 1px 2px oklch(0.2 0.02 165 / 0.06), 0 4px 16px oklch(0.2 0.02 165 / 0.06);
  --shadow-raised: 0 2px 4px oklch(0.2 0.02 165 / 0.08), 0 12px 32px oklch(0.2 0.02 165 / 0.10);
}
```
- Dark theme from the same hues: surfaces around `oklch(0.18–0.24 0.01 165)`, brand lightened to ~`0.72`, accent kept warm. Use CSS variables + `light-dark()` or a `.dark` class; check both themes for contrast.
- Type scale: 12 / 14 / 16 / 18 / 22 / 28 / 36 / 48. Headings in Instrument Serif with `letter-spacing: -0.01em`, `text-wrap: balance`. Body 16px Manrope, line-height 1.55.
- Spacing on a 4px grid. Cards: `radius-lg`, `shadow-soft`, 1px border.
- Slot chips: pill shape, brand-50 background, brand-700 text; selected = brand-600 fill + white text + subtle scale; taken = strikethrough + muted.
- Motion: 150–250ms, ease-out; skeletons shimmer only when `prefers-reduced-motion: no-preference`.
- Fonts self-hosted via `next/font` (no layout shift).
- Avatars: generated (initials on tinted background or DiceBear "notionists"/"shapes" style) — never photos of real people.

### 7.1 Motion system (Motion + Lottie)

Motion should make the product feel fast and alive, never slow it down. Every animation must have a job: show where something came from, confirm an action, or guide attention.

**Motion tokens** (`shared/ui/motion/tokens.ts`, mirrored as CSS variables)
| Token | Value | Use |
|---|---|---|
| `duration-fast` | 120 ms | hover, press, focus |
| `duration-base` | 200 ms | chips, tabs, toasts, small reveals |
| `duration-slow` | 320 ms | dialogs, sheets, week change |
| `duration-celebrate` | 600 ms | success moments only |
| `ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | entering elements |
| `ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | moving elements |
| `spring-snappy` | `{ type: 'spring', stiffness: 400, damping: 32 }` | selection indicators |
| `spring-gentle` | `{ type: 'spring', stiffness: 260, damping: 26 }` | sheets, layout reflow |

**Motion (`motion/react`) moments**
| Where | Animation |
|---|---|
| Slot chips | Hover lift 1px, press scale 0.97; the selected background is one shared `layoutId` pill that **slides between chips** (signature interaction) |
| Week strip | Changing week slides the chip grid ±16px + fade, direction-aware (`AnimatePresence` with `custom`) |
| Tabs (appointments, doctor portal) | Underline indicator with `layoutId` |
| Doctor cards | Stagger fade-up on first load only (40 ms stagger, max 8 cards); no stagger on filter changes |
| Dialogs | Fade + scale 0.98 → 1; exit faster than enter |
| Sheets | Slide from right (desktop) / bottom (mobile) with `spring-gentle`; drag-to-dismiss on mobile bottom sheets |
| Cancel appointment | Optimistic card collapses (`AnimatePresence` + `layout`), the list reflows smoothly; on rollback the card springs back |
| Slot taken | Taken chip does a short horizontal shake (respecting reduced motion), alternatives fade in staggered |
| Form errors | Error summary slides down; invalid fields get a brief border colour transition (no shaking text) |
| Landing | Headline reveals by line; before/after numbers count up when in view (`useInView`); a looping slot-picker demo pauses off-screen |
| Doctor card → profile | React `<ViewTransition>` morphs avatar and name |

**Lottie (dotLottie) moments**, each lazy-loaded, ≤ 40 KB, recoloured to the brand tokens, with a light and dark theme:
| File (`public/animations/`) | Where | Playback |
|---|---|---|
| `booking-confirmed.lottie` | Booking success | Once, ~1.2 s (check mark + calendar) |
| `empty-appointments.lottie` | No upcoming appointments | Gentle loop, paused off-screen |
| `empty-search.lottie` | No doctors match filters | Gentle loop, paused off-screen |
| `hero-calendar.lottie` | Landing hero | Loop, paused off-screen |
| `not-found.lottie` | 404 page | Once |
| `error-state.lottie` | Error pages and error states | Once |
| `role-patient.lottie`, `role-doctor.lottie` | Demo login cards | Play on hover/focus |

**Implementation rules**
- One wrapper: `shared/ui/lottie-animation.tsx`. Loads the player with `next/dynamic` (`ssr: false`), reserves space with a fixed aspect-ratio box (no layout shift), is `aria-hidden` (the text next to it carries the meaning), pauses when not in the viewport (IntersectionObserver), and shows a static first frame when `prefers-reduced-motion: reduce`.
- Lottie code must never be in the first-load JS of `/` or `/doctors`. Check it in the bundle-size job.
- Only animate `transform` and `opacity` (Motion `layout` animations are the exception). Nothing animates longer than 320 ms except the `celebrate` moments.
- Wrap the app in `<MotionConfig reducedMotion="user">` and use `LazyMotion` with `domAnimation`.
- Playwright runs with `reducedMotion: 'reduce'` so tests are stable. One visual test checks the full-motion version of the slot picker.
- Every animation file gets an entry in `docs/animation-credits.md` (source, author, license). Prefer animations you make yourself: design the frames in Figma and export with the LottieFiles plugin, or start from a LottieFiles asset whose license allows it and recolour it in the LottieFiles editor.

### Final UI check (before phase 8)
Squint test on each screen · phone, large screen, dark mode, keyboard-only pass · screen-reader pass (VoiceOver or NVDA) on the booking journey · screenshot all screens side by side for consistency · 5-second first impression from 2–3 people.

---

## 8. Quality gates

### Tests
| Layer | Tool | Must cover |
|---|---|---|
| Unit | Vitest | slot generation (incl. DST), policies, .ics generator, Zod schemas, result mapping of `23P01` |
| Component | Vitest Browser Mode + Testing Library | slot picker keyboard behaviour, booking form errors, optimistic cancel rollback |
| Integration | Vitest against real Postgres (Docker locally, `services: postgres` in CI) | book / reschedule / cancel actions, exclusion constraint, role & ownership checks |
| E2E | Playwright | the 5 journeys below |
| A11y | `@axe-core/playwright` in every E2E journey + Storybook a11y addon | zero serious/critical violations |
| Visual (optional) | Playwright screenshots for key screens in light/dark | |

**Critical journeys (Playwright):**
1. Patient filters by specialty + language → opens a doctor → books a slot → sees confirmation → appointment in Upcoming.
2. Patient reschedules an appointment to another day.
3. Patient cancels; cancelling within 24h is blocked with a message.
4. Race: two patients book the same slot concurrently → one `SLOT_TAKEN` with alternatives shown.
5. Doctor adds time off → the slot disappears from the public profile.

### CI (`.github/workflows/ci.yml`) — all required for merge
1. `pnpm install --frozen-lockfile`
2. type-check (`tsc --noEmit`)
3. lint (Oxlint + boundaries) and format check
4. unit + component tests with coverage (report in PR)
5. integration tests with Postgres service
6. build
7. Playwright E2E + axe against the built app
8. Lighthouse CI budgets: Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO ≥ 95; LCP ≤ 2.5s, CLS ≤ 0.1, TBT as INP proxy ≤ 200ms
9. Bundle size check: first-load JS per route budget (start at ≤ 120 KB gzip for `/` and `/doctors`; tighten after measuring)

All GitHub Actions pinned by commit SHA. Dependabot **security alerts** on; dependency updates done by you in a monthly `chore(deps)` PR (no bot commits — see §17).

### Security
- Every Server Action: Zod input + session + role + ownership.
- Strict CSP with nonces (set in `proxy.ts`), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`.
- Rate-limit `book` and demo-login actions (simple DB-based counter per IP/user, or Upstash if you prefer).
- Cron routes check `Authorization: Bearer ${CRON_SECRET}`.
- `pnpm-workspace.yaml`: `minimumReleaseAge` (e.g. 1440 minutes), only allow build scripts for an explicit list (`onlyBuiltDependencies`).
- No secrets in the client bundle; `.env.example` documents every variable.
- Keep Next.js/React on patched versions.

### Observability
- Sentry for client + server errors with source maps; tag errors with route and role (no personal data).
- Vercel Speed Insights / `useReportWebVitals` for real-user Core Web Vitals.

---

## 9. Phases (one PR each — keep the app shippable after every PR)

### Phase 0 — Baseline and reset
1. On the old code: `git tag v1-2021 && git push --tags`. Optionally create a `legacy-2021` branch.
2. Measure the old app and write `docs/baseline-2021.md`:
   - CRA 4 needs Node 16 (`nvm use 16`) or `NODE_OPTIONS=--openssl-legacy-provider` on newer Node.
   - `npm ci && npm run build` → record build time and total gzipped JS in `build/static/js`.
   - Serve (`npx serve -s build`) → Lighthouse (mobile) scores + LCP/CLS/TBT.
   - Run axe (browser extension or `@axe-core/cli`) on each page → number of issues.
   - Tests: 0. Dependencies: count, and number with known vulnerabilities (`npm audit` summary).
   - Note: the dummyapi.io doctors source may no longer respond — record that.
   - List the known bugs (these go into the case study): date/time fields swapped in the booking form; Book button bypasses form validation; two `autoFocus` inputs; doctor select value mismatch; broken `aria-labelledby`; data lost on reload; no double-booking protection; API key committed in `constants.ts`.
3. Rename the repo on GitHub (Settings → Repository name → `termio`). Update description, website, topics (`nextjs`, `react`, `typescript`, `postgres`, `drizzle`, `accessibility`, `healthcare`, `scheduling`, `playwright`).
4. On `main`: remove the old source (history is kept), commit "chore: start v2 rebuild (v1 preserved at tag v1-2021)".

### Phase 1 — Foundation
- `create-next-app` (TS, App Router, Tailwind, Turbopack, `src/`), enable React Compiler and `cacheComponents`.
- pnpm config, strict tsconfig, Oxlint + boundaries lint, Prettier, pre-commit hooks, commitlint (conventional commits).
- Repository standards from §17: PR/issue templates, CODEOWNERS, CONTRIBUTING, SECURITY, LICENSE, CHANGELOG, .editorconfig, .nvmrc, `commit-msg` hook that rejects AI attribution lines, `commit-check.yml`, `codeql.yml`, `dependency-review.yml`.
- Motion foundation from §7.1: motion tokens, `MotionConfig` + `LazyMotion`, `lottie-animation.tsx` wrapper, `docs/animation-credits.md`.
- Tokens + fonts + base `shared/ui` (Button, Input, Select, Dialog, Sheet, Tabs, Badge, Card, Skeleton, Toast) customised to §7.
- App shell, theme toggle, skip link, `not-found`, `error`.
- `shared/config/env.ts` with Zod.
- Vitest + Playwright + Storybook wired with one smoke test each.
- CI workflow (steps that exist so far), Lighthouse CI on `/`.
- `AGENTS.md`, `CLAUDE.md` (imports AGENTS.md), `.env.example`, ADRs 0001, 0002, 0006.
- **Done when:** CI green, Lighthouse 95+ on the placeholder landing, boundary lint provably fails on a bad import.

### Phase 2 — Data and auth
- Docker Compose Postgres, Drizzle schema, migrations incl. the custom exclusion-constraint SQL, deterministic seed.
- Better Auth with role + demo flows, `/login`, role guards, demo banner.
- Integration test proving the exclusion constraint rejects overlaps.
- ADRs 0003, 0004, 0007.
- **Done when:** `pnpm install`, `docker compose up -d`, `pnpm db:setup`, `pnpm dev` works from a fresh clone; demo login works for both roles.

### Phase 3 — Doctor search and profile
- Queries, filters with nuqs, streaming results, skeletons, empty state, profile page with cached data, `nextAvailableSlot`.
- `generateSlots` + full unit test suite (DST cases).
- Week strip + slot chips (read-only selection for now) in Storybook.
- **Done when:** journey 1 works up to "slot selected"; DST tests pass; axe clean.

### Phase 4 — Booking
- Booking action (Zod, auth, policies, `23P01` → `SLOT_TAKEN`), intercepting-route modal + full page, confirmation view, alternatives on conflict.
- Playwright journeys 1 and 4.
- ADR 0005.
- **Done when:** race test passes reliably 10/10 runs.

### Phase 5 — Patient appointments, reschedule, cancel, calendar, email
- Lists with tabs, optimistic cancel/reschedule with rollback, 24h policy, `.ics` route, email templates, outbox page, reminder cron.
- Playwright journeys 2 and 3.
- **Done when:** actions feel instant, failures roll back with a clear toast, `.ics` imports cleanly into Google Calendar and Apple Calendar.

### Phase 6 — Doctor portal
- Today timeline, week grid / mobile agenda, appointment side sheet, cancel with reason, availability rules editor with validation and impact preview, time off.
- Playwright journey 5.
- **Done when:** a doctor can change hours and see the effect on the public profile immediately.

### Phase 7 — Hardening
- Sentry, Speed Insights, CSP, rate limiting, security headers, nightly demo reset cron.
- Full CI incl. integration tests, bundle-size and Lighthouse budgets on `/`, `/doctors`, `/doctors/[slug]`.
- Manual keyboard + screen-reader pass; fix findings.
- (Stretch) next-intl EN/DE, ⌘K palette.
- ADR 0008.
- **Done when:** all gates in §8 are green and required for merge.

### Phase 8 — Showcase
- CD from §17: Vercel previews with Neon branches, `deploy.yml` (migrate → deploy → smoke test → rollback on failure).
- Deploy to Vercel + Neon, custom domain, set cron jobs and env vars.
- Re-measure with the same method as Phase 0 → add a before/after table to the README and case study.
- README (template in §10), `docs/case-study.md`, architecture diagram (Mermaid in README), screenshots (light + dark) and a GIF of the booking + race scenario.
- Record a 2-minute walkthrough video (script in §11).
- Update the GitHub profile (see §12).

---

## 10. README template

```md
# Termio
Book a doctor in under a minute — with real availability and no double-booking.

[Live demo](https://…) · [Case study](docs/case-study.md) · [2-min video](https://…)
![CI](badge) ![Lighthouse](badge) ![Coverage](badge)

<screenshot: slot picker, light + dark>

## Try it
Open the live demo → "Try as patient" or "Try as doctor". No sign-up. Data resets nightly.

## What's interesting here
- Double-booking is impossible: a Postgres exclusion constraint, not just UI checks (ADR-003)
- DST-safe slots with Temporal, fully unit-tested (ADR-004)
- Search state in the URL, results streamed with React Server Components
- Optimistic reschedule/cancel with rollback
- WCAG 2.2 AA: keyboard-first slot picker, axe in CI, manual screen-reader pass

## Before → after (rebuild of my 2021 version)
| | 2021 | 2027 |
|---|---|---|
| Tests | 0 | … |
| Lighthouse perf / a11y | … | … |
| First-load JS | … | … |
| Known bugs | 8 | 0 |

## Architecture
<mermaid diagram: app → features → shared; Server Actions → Drizzle → Postgres>

## Run locally
pnpm install
docker compose up -d
pnpm db:setup        # migrate + seed
pnpm dev

## Tests
pnpm test · pnpm test:e2e · pnpm storybook

## Decisions
See docs/adr/.

## Engineering process
Every change went through an issue, a reviewed PR, tests and CI. AGENTS.md documents the conventions. (Optional: add a line on how you use AI tools; many teams value seeing that you use them with review and tests.)

## My role
Sole designer and developer.
```

---

## 11. Telling the story

### Case study (`docs/case-study.md`, ~1 page)
**Problem** → booking a doctor in Germany often means phone queues; slot systems must never double-book. **Constraints** → solo, demo data only, must be accessible and fast on mobile. **Decisions** → the ADRs in one line each, with the trade-off. **Results** → before/after numbers, test counts, Lighthouse, race test. **What I'd do next** → real practice-management integration, waitlist for cancelled slots, SMS reminders, multi-practice admin.

### 2-minute video script
- 0:00–0:15 — The problem and the one-sentence product.
- 0:15–0:50 — Patient: filter → profile → pick slot → book → add to calendar.
- 0:50–1:10 — Race: two windows, same slot, one gets "Just taken" + alternatives. "This is enforced by the database."
- 1:10–1:30 — Doctor: add time off → slot disappears from the public profile.
- 1:30–1:50 — Code tour: feature folders, the constraint migration, DST tests, CI checks.
- 1:50–2:00 — Before/after numbers, link to the case study.

### 30-second interview pitch
"I rebuilt a 2021 take-home into Termio, a doctor-booking app. The interesting part is correctness: double-booking is blocked by a Postgres exclusion constraint, and slot generation is DST-safe with Temporal and fully tested. It's Next.js 16 with Server Components, fully keyboard-accessible, Lighthouse 95+, and every journey is covered by Playwright in CI. Going from zero tests and 8 known bugs to that is the story I like to tell."

### LinkedIn / blog post idea
"How one line of SQL made double-booking impossible" — the exclusion constraint, the race test, mapping `23P01` to a friendly UI.

---

## 12. GitHub profile follow-up (after Phase 8)
- Pins, in order: **erlangen-cricket-club**, **ecc-app**, **termio**, then Tic-Tac-Toe and the next restructured project.
- Unpin and archive `tool-support` (or give it a short "early work" README).
- Profile README: add a "Featured public projects" section with one line + live link each.

---

## 13. ADRs to write (`docs/adr/NNNN-kebab-title.md`, e.g. `0003-prevent-double-booking-with-exclusion-constraint.md`: Context · Decision · Alternatives · Consequences)
1. Rebuild instead of incremental migration
2. Next.js 16 App Router with Cache Components
3. Prevent double-booking with a Postgres exclusion constraint (vs app-level locks / serializable transactions)
4. Store appointments as UTC ranges, rules in local time, compute with Temporal
5. Server Actions with typed results instead of REST/tRPC
6. Feature folders with enforced import boundaries
7. Demo auth: ephemeral patients, shared demo doctor, nightly reset
8. Tailwind v4 tokens + customised shadcn on accessible primitives

---

## 14. Environment variables (`.env.example`)
```
DATABASE_URL=postgres://termio:termio@localhost:5432/termio
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
CRON_SECRET=
RESEND_API_KEY=            # optional; without it emails go to /demo/outbox
EMAIL_FROM=
SENTRY_DSN=                # optional locally
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## 15. Legal / ethics note (not legal advice)
Fictional doctors and data only; a visible demo banner; no health data collected; consider a simple privacy page and (for a public site in Germany) an Impressum — check what applies to a personal portfolio project.

---

## 16. Design source: the `design/` folder (source of truth for UI)

The finished Figma screens are exported as screenshots into **`design/`** at the repository root. Build every screen from these screenshots.

### How to use it
1. **Inventory first (Phase 1).** List every image in `design/`, look at each one, and write `design/README.md`: a table mapping each file to its screen, state, viewport (desktop/mobile) and theme (light/dark), plus a list of screens or states from §6 that have **no** screenshot yet. Don't rename or move files without the owner's approval.
2. **Before building a screen,** open all of its screenshots (desktop, mobile, light, dark, every state) and describe the layout back in the plan: grid, spacing, type sizes, components used, states.
3. **Build with our system, not by copying pixels:** use the tokens (§7), the motion system (§7.1) and `shared/ui` components. Map what you see to the nearest token; if a colour or size in a screenshot doesn't match any token, list it and ask before adding a token.
4. **Compare when done:** run the page at the same viewport size, take a screenshot (Playwright), put it next to the design screenshot, list every difference (spacing, type size/weight, colour, radius, shadow, alignment, states, mobile layout) and fix them. Repeat until only intentional differences remain, and list those in the PR.
5. **If the screenshot and this plan disagree** (e.g. a field the plan doesn't have, or a missing state), ask. Missing states (loading, empty, error, focus, disabled) are designed by following the patterns visible in the other screenshots.

### Expected contents (names are a suggestion; the inventory maps the real names)
```
design/
  foundations/      colours, typography, components, motion page
  search/           doctor search (desktop, mobile, light, dark, empty, loading)
  profile/          doctor profile + slot picker states
  booking/          booking dialog: form, validation error, slot taken, success
  appointments/     list, under-24h state, cancel dialog, reschedule sheet, empty state
  doctor/           today, week, mobile agenda, side sheet, availability, time off
  marketing/        landing, login, 404, error
  illustrations/    frames for the Lottie animations
```
Suggested file naming for new exports: `<screen>--<state>--<desktop|mobile>--<light|dark>.png`, e.g. `booking-dialog--slot-taken--desktop--light.png`.

### Optional: Figma file
Figma file link (if the Figma MCP server is connected, use it only to read exact values such as variables, spacing and font sizes; the screenshots stay the visual reference): https://www.figma.com/design/gEU2YCcyEqzd83jXD6AzyW/Termio-%E2%80%94-App-design?node-id=15-14485 (Starter plan: MCP calls are rate-limited, so rely on the screenshots)

---

## 17. Git, PRs and CI/CD standards

### Identity and authorship
- Every commit is authored by **Saqib Rafiq** with an email verified on your GitHub account (or your `ID+username@users.noreply.github.com` address). GitHub builds the contributors list from commit authors, so only your name appears.
- **No AI attribution** anywhere: no `Co-Authored-By: Claude …` trailers, no "Generated with Claude Code" lines in commits or PR bodies. Enforced three ways: Claude Code settings (RUNBOOK A4), the rule in AGENTS.md, and a `commit-msg` hook + CI check that reject those lines.
- **No bot commits** on `main`: no Renovate/Dependabot version PRs, no release bots. You update dependencies and the changelog yourself.
- Commits signed with an SSH key, so every commit shows **Verified**.

### Repository settings (GitHub → Settings)
- Merge: **squash merging only**; default message = PR title + description; auto-delete head branches.
- Ruleset on `main`: require a pull request, require status checks (`ci / typecheck`, `ci / lint`, `ci / unit`, `ci / integration`, `ci / build`, `ci / e2e`, `ci / lighthouse`, `ci / bundle-size`, `commit-check`, `codeql`), require linear history, require signed commits, require conversation resolution, block force pushes and deletions.
- Security: Dependabot alerts, secret scanning + push protection, CodeQL.
- About: description, website (live URL), topics.

### Repository files
| File | Content |
|---|---|
| `.github/pull_request_template.md` | Summary · Linked issue (`Closes #`) · Screenshots light/dark · How to test · Checklist (tests, a11y, docs, ADR) |
| `.github/ISSUE_TEMPLATE/bug_report.yml`, `feature_request.yml`, `config.yml` | Structured forms |
| `.github/CODEOWNERS` | `* @Saqibrafiq` |
| `CONTRIBUTING.md` | Setup, branch/commit rules, how to run checks |
| `SECURITY.md` | How to report a vulnerability |
| `LICENSE` | MIT |
| `CHANGELOG.md` | Keep a Changelog format, updated in each PR under `## [Unreleased]` |
| `.editorconfig`, `.nvmrc`, `.gitattributes` | Consistent editors, Node version, line endings |

### Workflow
- **One GitHub issue per phase** (task list inside), tracked on a GitHub Project board (Backlog → In progress → In review → Done). Each PR says `Closes #<issue>`.
- Branch from `main` → small PRs (aim for < 400 changed lines; split big phases into several PRs) → CI green → self-review the diff on GitHub → squash merge.
- PR title = Conventional Commit (`feat(booking): add slot conflict handling`), checked in CI.
- Releases: tag milestones with SemVer pre-releases (`v2.0.0-alpha.1` after Phase 4, `v2.0.0-beta.1` after Phase 7, `v2.0.0` at launch) and publish GitHub Releases with notes from `CHANGELOG.md`.

### CI (`.github/workflows/`)
| Workflow | Trigger | Jobs |
|---|---|---|
| `ci.yml` | PR, push to `main` | `typecheck`, `lint` (+ format check), `unit` (coverage), `integration` (Postgres service), `build`, `bundle-size`, `e2e` (Playwright + axe against the built app, traces uploaded on failure), `lighthouse` |
| `commit-check.yml` | PR | Conventional PR title, every commit message valid, no AI attribution lines, author email matches the allowed list |
| `codeql.yml` | PR, weekly | Security scan |
| `dependency-review.yml` | PR | Blocks known-vulnerable or disallowed-license dependencies |
| `deploy.yml` | push to `main` (after CI) | migrate → deploy → smoke test (see CD) |

All workflows: actions pinned by SHA, top-level `permissions: contents: read` (widen per job only when needed), `concurrency` with `cancel-in-progress` on PRs, pnpm store cache.

### CD
- **Preview**: Vercel Git integration deploys every PR to a preview URL; the Neon integration gives each preview its own database branch, so previews never touch production data.
- **Production**: automatic Vercel production deploys turned off. `deploy.yml` on `main`: run `pnpm db:migrate` against production (GitHub environment `production` with required secrets) → `vercel build --prod` + `vercel deploy --prebuilt --prod` → Playwright smoke test against the live URL → on failure, alert and roll back with `vercel rollback`.
- Migrations are always backward-compatible (expand → migrate data → contract in a later release), so
