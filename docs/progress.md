# Progress

## Phase 0 — Baseline and reset (2026-12-18)

### Done

- Tagged the 2021 code as `v1-2021` (commit `96c0aae`), locally only; the owner pushes it.
- Measured the old app and wrote `docs/baseline-2021.md`: build time, JavaScript size, Lighthouse (mobile) and axe on all 4 routes, tests, dependencies, audit, API status, and the 8 known bugs with file and line references.
- Removed the old source from `main` (`src/`, `public/`, `package.json`, `package-lock.json`, `yarn.lock`, `tsconfig.json`). History is kept, and the tag still has everything.
- Kept `design/` (73 PNG screenshots), `docs/`, `AGENTS.md`, `CLAUDE.md`, `.gitignore`, plus a short placeholder `README.md`.

### Decisions

- **No Node 16 / nvm:** built the old app on Node 24 with `NODE_OPTIONS=--openssl-legacy-provider` (allowed by PLAN.md). This is recorded in the baseline method.
- **yarn instead of npm for the baseline:** `npm ci` fails on the stale 2021 lockfile, so the install used the committed `yarn.lock`. This is itself a baseline finding.
- **No `legacy-2021` branch:** the tag is enough.
- **Kept `.gitignore` and a placeholder README** so the GitHub page isn't empty and `node_modules` can't be committed by accident.
- **`design/` file names left unchanged** (PLAN.md §16); Phase 1 maps them in `design/README.md`.

### Owner to do

- Set git identity globally if not done (`git config --global user.name/user.email`). The Phase 0 commit used the name and email from the existing history.
- ~~Push, rename repo to `termio`, rename branch to `main`.~~ Done 2026-12-18.
- Set repo description and topics on GitHub.
- Consider revoking the committed dummyapi.io `APP_ID` (it stays in git history).
- ~~Install the GitHub CLI (`gh`).~~ Done 2026-12-18 (gh 2.108, signed in as Saqibrafiq). Git identity set globally.

### Open questions (Phase 0)

- Lighthouse numbers are single runs. Should Phase 8 use the median of 3 runs for both before and after? (Would need re-measuring the baseline the same way.)
- The `design/` folder has no foundations page (colours, type, motion) and no dark screenshots for landing, login, booking or 404/error. Phase 1 will list the gaps in detail.

## Phase 1 — Foundation (in progress, branch `feat/foundation`)

### Step 1: design inventory and tokens (approved 2026-12-18)

Decisions (owner OK):

1. Seed 36 doctors in Erlangen, Nuremberg, Munich (design), not ~40 in 4 cities.
2. Add Neurology as the 11th specialty.
3. Add `practice_name`, `practice_phone`, `access_note`, `focus_tags`, `accepting_new_patients` to `doctors` (Phase 2).
4. Leave the doctor portal "Patients" page out of v2.
5. Landing copy says "Postgres exclusion constraint", not "unique slot constraint … one transaction".
6. Apply the token proposals below: add the extra tokens; specialty text uses `brand-700`; text on danger tint uses `danger-700`.

- Looked at all 73 screenshots and wrote `design/README.md` (file → screen, state, viewport, theme, route, plus missing screens and states).
- Read colours from the screenshots' pixels and compared them with PLAN.md §7.

| Token                                | Seen in design                                                            | PLAN.md §7                     | Contrast                                               | Proposal                                           |
| ------------------------------------ | ------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------ | -------------------------------------------------- |
| `surface` (page)                     | `#f8fbf9` = oklch(0.985 0.004 157)                                        | oklch(0.985 0.004 165)         | —                                                      | keep plan                                          |
| `surface-raised` (cards)             | `#ffffff`                                                                 | — (not in plan)                | —                                                      | **add**                                            |
| `surface-2`                          | `#f0f5f2` = oklch(0.966 0.007 160)                                        | oklch(0.965 0.006 165)         | —                                                      | keep plan                                          |
| `border`                             | `#d9e0dd` = oklch(0.900 0.009 169)                                        | oklch(0.90 0.008 165)          | —                                                      | keep plan                                          |
| `fg`                                 | `#121e18` = oklch(0.221 0.021 162)                                        | oklch(0.22 0.02 165)           | 16.5 on surface                                        | keep plan                                          |
| `muted-fg`                           | `#5c6661` = oklch(0.500 0.015 164)                                        | oklch(0.50 0.015 165)          | 5.7 on surface, 5.4 on surface-2                       | keep plan                                          |
| `brand-50`                           | `#e9faf2` = oklch(0.970 0.021 166)                                        | oklch(0.97 0.02 165)           | —                                                      | keep plan                                          |
| `brand-100`                          | `#d0f1e1` = oklch(0.930 0.041 165)                                        | oklch(0.93 0.04 165)           | —                                                      | keep plan                                          |
| `brand-500`                          | `#338d6b` = oklch(0.580 0.101 165)                                        | oklch(0.58 0.10 165)           | **4.07 on white (fails)** where used as specialty text | keep token; use `brand-700` for text               |
| `brand-600` (primary)                | `#117555` = oklch(0.501 0.100 165)                                        | oklch(0.50 0.10 165)           | white on it 5.7                                        | keep plan                                          |
| `brand-700`                          | `#015f43` = oklch(0.430 0.090 165)                                        | oklch(0.43 0.09 165)           | 7.1 on brand-50                                        | keep plan                                          |
| `brand-800` (pressed)                | `#01583e` = oklch(0.408 0.085 165)                                        | —                              | —                                                      | **add**                                            |
| `accent-400`                         | `#f7ac4d` = oklch(0.800 0.140 70)                                         | oklch(0.80 0.14 70)            | fg on it 9.0                                           | keep plan                                          |
| `accent-50` (warning bg)             | `#fff4e5` = oklch(0.972 0.023 76)                                         | —                              | —                                                      | **add**                                            |
| `accent-700` (warning text)          | `#8c4a0a` = oklch(0.481 0.112 56)                                         | accent-600 oklch(0.62 0.15 55) | 6.2 on accent-50                                       | **add accent-700**; keep accent-600 for icons only |
| `danger`                             | `#d33a3c` = oklch(0.579 0.190 25)                                         | oklch(0.58 0.19 25)            | white on it 4.7; **4.10 on danger-50 (fails)**         | keep; use `danger-700` for text on tint            |
| `danger-50`                          | `#fcebeb`                                                                 | —                              | —                                                      | **add**                                            |
| `danger-600 / 700` (hover / pressed) | `#be3436` / `#ad3031`                                                     | —                              | 4.9 / 5.6 on danger-50                                 | **add**                                            |
| Dark `bg` / `surface` / `surface-2`  | oklch(0.191 / 0.230 / 0.265, 0.013–0.017, 163)                            | "0.18–0.24"                    | —                                                      | matches plan                                       |
| Dark `border`                        | oklch(0.319 0.014 167)                                                    | —                              | —                                                      | add                                                |
| Dark `fg`                            | `#e9f1ed` = oklch(0.951 0.010 165)                                        | —                              | 14.6 on dark surface                                   | add                                                |
| Dark `brand`                         | `#58ba93` = oklch(0.719 0.110 165)                                        | "≈ 0.72"                       | 7.8 on dark bg                                         | matches plan                                       |
| Dark `brand-50` (chip bg)            | oklch(0.295 0.040 166)                                                    | —                              | —                                                      | add                                                |
| Dark `accent-50` (warning bg)        | oklch(0.298 0.042 74)                                                     | —                              | —                                                      | add                                                |
| `success`                            | uses brand colours (`Confirmed` badge = brand)                            | oklch(0.60 0.13 150)           | —                                                      | not seen; keep plan for icons                      |
| Fonts                                | Condensed display serif for headings and numbers, geometric sans for body | Instrument Serif + Manrope     | —                                                      | matches visually                                   |
| Radius                               | Chips and pills fully round; cards look ≈ 16–20 px; buttons ≈ 10–12 px    | sm 8 / md 14 / lg 20 / full    | —                                                      | keep plan (estimate from pixels)                   |
| Disabled button text                 | white on `#97c3b4` = 1.95                                                 | —                              | exempt (disabled)                                      | keep                                               |

### Step 2, PR 1: project setup and checks (branch `feat/foundation`)

Done:

- Next.js 16.5.3 app (App Router, Turbopack, React Compiler, `cacheComponents`), strict TypeScript, Tailwind 4.3, placeholder landing page.
- pnpm `minimumReleaseAge: 1440` and `onlyBuiltDependencies` allow-list.
- Oxlint + ESLint (only `boundaries/dependencies` and React hooks / Compiler rules), Prettier with the Tailwind plugin.
- lefthook: pre-commit (oxlint, eslint, prettier on staged files), commit-msg (`scripts/check-commit-message.js` + commitlint).
- `shared/config/env.ts` (Zod) with unit tests, `.env.example`.
- Vitest 5 (unit), Playwright + axe (smoke test on desktop and mobile against the production build).
- `.github`: CI (`typecheck`, `lint` + format, `unit`, `build`, `e2e`), `commit-check`, `codeql`, `dependency-review`; all actions pinned by commit SHA, `permissions: contents: read` by default.
- Repo files: PR and issue templates, CODEOWNERS, CONTRIBUTING, SECURITY, LICENSE (MIT), CHANGELOG, `.editorconfig`, `.nvmrc` (24), `.gitattributes`.
- ADRs 0001, 0002, 0006.

Proofs:

- Boundary lint: temporary files with a deep import from `app/`, a feature → feature import and a `shared/` → feature import gave 3 `boundaries/dependencies` errors; the allowed `app/` → `features/doctors` (index) import passed. Files removed.
- commit-msg hook: in a throwaway repo, `git commit` with `Co-Authored-By: Claude <noreply@anthropic.com>` was rejected by lefthook; a human `Co-Authored-By` line passes.

Checks run: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` (2 passed), `pnpm build`, `pnpm test:e2e` (2 passed). All green.

Decisions:

- **TypeScript 6.0.3**, not 7.1.2: `typescript-eslint` supports `<6.1` and Next.js type checking needs the JS compiler API that TS 7 (native) does not provide yet. Recorded in ADR 0002.
- **Vitest 5.1** (latest stable) instead of the plan's Vitest 4.
- **Storybook moves to PR 2**, together with the first real components, so its smoke test covers something real.
- `commit-check` enforces author emails only when the repository variable `ALLOWED_AUTHOR_EMAILS` is set (owner to add in GitHub → Settings → Variables).

### Step 2, PR 2a: tokens, fonts, Storybook, display components (branch `feat/design-system`)

Done:

- Tokens in `src/app/globals.css` (light + `.dark`), exposed through `@theme inline`; type scale 12–48, radii, shadows, motion durations.
- `src/shared/ui/tokens.test.ts`: 42 contrast checks (18 text pairs at 4.5:1, 3 UI pairs at 3:1, both themes), all passing.
- Fonts via `next/font` (`src/shared/ui/fonts.ts`), `cn()` with tailwind-merge aware of our tokens.
- Components: Button, IconButton, Badge, Avatar (+ `getInitials` unit tests), Alert, Card, Skeleton, each with stories.
- Storybook 11 (`@storybook/nextjs-vite`, a11y and themes addons, `@tailwindcss/vite`), CI job `storybook`.
- ADR 0008.

Design comparison (Storybook screenshots at 1x vs `design/*.png`): sizes measured from the screenshots (button 32/40/48, chip 40/32, badge 24, avatar 32/48/72, icon button 36, radius md ≈ 14 px). Fixed after comparing: loading buttons keep full colour (were faded), alert borders full colour and 16 px title, avatar initials larger.

Decisions:

- **Design files and agent files are local-only** (owner request): `design/`, `AGENTS.md`, `CLAUDE.md` are untracked and ignored; they remain in the history of `main` (commits up to PR 1). Public conventions moved to `CONTRIBUTING.md`.
- **PR 2 split** into 2a (this) and 2b (form controls and overlays) to stay near the 400-line guideline.
- Loading buttons use `aria-disabled` + `aria-busy` instead of `disabled`, so they keep their colour and focus.
- Next.js `agentRules` / `agentUpgrade` turned off: `next dev` was appending its own blocks to AGENTS.md.
- Base UI is 1.9.0: 1.10.0 was younger than the 24-hour `minimumReleaseAge`.
