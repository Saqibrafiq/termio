# Termio — Build Runbook (start to finish)

Everything you give Claude Code in VS Code, in order. Keep this file at `docs/RUNBOOK.md`.
**You** = things only you can do (accounts, secrets, approvals). **Prompt** = paste into Claude Code.

---

## Part A — Before the first session

### A1. Install on your computer
- [ ] Node.js 24 LTS (`node -v`) — and `nvm` so you can switch to Node 16 for Phase 0
- [ ] pnpm (`corepack enable` then `pnpm -v`)
- [ ] Docker Desktop (running) — local Postgres from Phase 2
- [ ] Git + GitHub CLI (`gh auth login`)
- [ ] Claude Code in VS Code (the Figma plugin is optional — the screenshots in `design/` are the main design source)

### A2. Accounts (free tiers are enough)
| Needed by | Account | Why |
|---|---|---|
| Phase 0 | GitHub | Rename repo to `termio` |
| Phase 2 (optional) / Phase 8 | **Neon** | Production Postgres |
| Phase 8 | **Vercel** | Hosting + cron jobs |
| Phase 5 (optional) | Resend | Real emails (without it, emails go to the demo Outbox) |
| Phase 7 (optional) | Sentry | Error tracking |
| Phase 8 (optional) | A domain (e.g. termio.app or similar) | Custom domain |

### A3. Prepare the repo
1. Put the files in place: `docs/PLAN.md`, `docs/RUNBOOK.md`, `AGENTS.md`, `CLAUDE.md` (root).
2. Put your Figma screenshots in **`design/`** at the repo root (PNG, 2x export). Every screen and state you designed: desktop + mobile, light + dark. Sub-folders per area are nice but not required — Phase 1 creates an index. If you like, add the Figma file link in PLAN.md §16 too.
3. Don't commit yet — Phase 0 does it after tagging the old version.

### A4. Git identity, signing and no AI attribution (do this once)
1. Your identity (use an email verified on your GitHub account, or your GitHub noreply address from Settings → Emails):
   ```
   git config --global user.name "Saqib Rafiq"
   git config --global user.email "<your verified or noreply email>"
   ```
2. Signed commits ("Verified" badge): create an SSH key if needed, add it on GitHub as a **Signing key**, then:
   ```
   git config --global gpg.format ssh
   git config --global user.signingkey ~/.ssh/id_ed25519.pub
   git config --global commit.gpgsign true
   ```
3. Turn off Claude Code's attribution in your **user** settings `~/.claude/settings.json` (keep it out of the repo):
   ```json
   {
     "attribution": { "commit": "", "pr": "", "sessionUrl": false }
   }
   ```
   AGENTS.md repeats the rule, and Phase 1 adds a commit-msg hook and a CI check that reject attribution lines, so nothing slips through.
4. Optional: if you don't want a `CLAUDE.md` file visible in the repo, add `CLAUDE.md` to `.git/info/exclude` (local-only ignore) instead of committing it. `AGENTS.md` is tool-neutral and can stay.

### A5. GitHub repository settings (after Phase 0's rename)
- General → Pull Requests: allow **squash merging** only, default message "Pull request title and description", **Automatically delete head branches**.
- Rules → Rulesets → new branch ruleset for `main`: require pull request, require status checks (add them after Phase 1 CI exists), require linear history, require signed commits, require conversation resolution, block force pushes.
- Code security: Dependabot alerts on, secret scanning + push protection on. Leave Dependabot *version updates* off (no bot commits).
- Projects: create a board "Termio v2" with columns Backlog / In progress / In review / Done, and one issue per phase.

### A6. Secrets you'll generate later (never paste them into the chat)
```
openssl rand -base64 32   # BETTER_AUTH_SECRET
openssl rand -hex 32      # CRON_SECRET
```
Put them in `.env.local` yourself. Claude only edits `.env.example`.

---

## Part B — The routine for EVERY phase

1. **You:** move the phase issue to *In progress*, then `git checkout main && git pull`
2. **You:** start a fresh Claude session (`/clear`, or a new chat) — one phase per session keeps it sharp.
3. **You:** switch to **plan mode** (Shift+Tab until it says plan mode).
4. **Prompt:** the phase prompt from Part C.
5. **You:** read the plan. Push back on anything vague. Approve.
6. Let it work. Approve tool permissions as they come. Answer its questions.
7. **Prompt:** the *Review before PR* prompt (Part D1).
8. **You:** run the app yourself and click through. Check the "Done when" list.
9. **Prompt:** the *Open PR* prompt (Part D2).
10. **You:** wait for CI green → read the diff on GitHub → squash merge → check the commit on `main` shows only you as author and **Verified** → close the issue.
11. Next phase → back to step 1.

> If the session gets long or confused: use the *Handoff* prompt (D4), then start a new session.

---

## Part C — Phase prompts

### Phase 0 — Baseline and reset
**You first:** have Node 16 available (`nvm install 16`).

**Prompt:**
```
Read CLAUDE.md, AGENTS.md and docs/PLAN.md (especially §9 Phase 0 and §12).
We're doing Phase 0 only: baseline and reset.
1. Create the tag v1-2021 on the current code (I will push it).
2. Measure the old 2021 app exactly as described in Phase 0 (build time, gzipped JS, Lighthouse mobile scores, axe issue count per page, tests, npm audit summary). Use Node 16 via nvm for the old app.
3. Write docs/baseline-2021.md with the numbers, the method (so we can repeat it in Phase 8), and the list of known bugs.
4. Remove the old source from main (history stays), keep design/, docs/, AGENTS.md, CLAUDE.md, and commit with: "chore: start v2 rebuild (v1 preserved at tag v1-2021)".
5. Create docs/progress.md with a "Phase 0" section: what was done, decisions, open questions.
Plan first. Wait for my approval.
```
**You after:** `git push origin main --tags` → GitHub → Settings → rename repo to `termio` → update local remote (`git remote set-url origin …`) → set description, website (later), topics.

**Done when:** tag exists on GitHub, `docs/baseline-2021.md` has real numbers, `main` contains only design/, docs/ and the agent files.

---

### Phase 1 — Foundation + design system
**Prompt:**
```
Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md. We're doing Phase 1 (foundation).
Step 1: The finished designs are screenshots in the design/ folder. Follow PLAN.md §16: look at every image in design/ and write design/README.md (file → screen, state, viewport, theme), plus a list of screens/states from PLAN.md §6 that have no screenshot. Then, from the foundations/design-system screenshots, compare colours, typography, radius, spacing and shadows with the PLAN.md §7 tokens and show me a table (token, value seen in design, plan value, contrast result). If the Figma MCP server is connected and a file link is in §16, use it only to confirm exact values. Wait for my OK on the inventory and the token table.
Step 2: Plan the rest of Phase 1 as listed in PLAN.md §9: Next.js 16 app (src/, App Router, Turbopack, React Compiler, cacheComponents), strict TypeScript, pnpm security settings, Oxlint + import-boundary rules, Prettier, pre-commit hooks, commitlint, Tailwind v4 @theme tokens (light + dark), fonts via next/font, shared/ui components matching the component screenshots in design/ (each with a Storybook story covering all states), app shell + theme toggle + skip link + not-found + error pages, env validation, Vitest + Playwright + Storybook smoke tests, CI workflow with Lighthouse CI on "/", .env.example, ADRs 0001, 0002, 0006.
Also set up the repository standards from PLAN.md §17 (PR and issue templates, CODEOWNERS, CONTRIBUTING, SECURITY, LICENSE, CHANGELOG, .editorconfig, .nvmrc, a commit-msg hook that rejects AI attribution lines, commit-check.yml, codeql.yml, dependency-review.yml) and the motion foundation from §7.1 (motion tokens, MotionConfig + LazyMotion, the lottie-animation wrapper, docs/animation-credits.md, a Storybook story showing the motion tokens).
Use the motion page screenshots in design/ (if present) for the motion specs.
Prove the boundary rule works with a deliberately bad import that fails lint (then remove it). Prove the commit-msg hook rejects a message containing "Co-Authored-By: Claude".
Check package versions with pnpm view before installing. Update docs/progress.md at the end.
Plan first, wait for approval.
```
**Done when:** `pnpm dev` shows the app shell matching the design/ screenshots in light/dark; design/README.md exists, Storybook shows every component state, CI green, Lighthouse 95+ on `/`.

---

### Phase 2 — Database and demo login
**You first:** Docker Desktop running. Create `.env.local` with `BETTER_AUTH_SECRET` and `CRON_SECRET` (Part A6) once Claude has written `.env.example`.

**Prompt:**
```
Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md. We're doing Phase 2 (data and auth).
Follow PLAN.md §3 (data model, the exclusion constraints as a custom drizzle-kit SQL migration, indexes, policies, deterministic seed) and §5 (Better Auth with roles, "Try as patient" creating an ephemeral demo patient, "Try as doctor" signing in as Dr. Lena Hoffmann, role guards, demo banner, /login page built from the login screenshots in design/).
Add docker-compose.yml for local Postgres, the pnpm db:* scripts, and an integration test proving the database rejects overlapping bookings for the same doctor and for the same patient.
Write ADRs 0003, 0004, 0007. Update docs/progress.md.
Never ask me to paste secrets into chat; tell me which variables to put in .env.local.
Plan first, wait for approval.
```
**Done when:** fresh clone → `pnpm install`, `docker compose up -d`, `pnpm db:setup`, `pnpm dev` works; both demo logins work; overlap integration test passes.

---

### Phase 3 — Doctor search and profile
**Prompt:**
```
Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md. We're doing Phase 3.
Include the Motion and Lottie moments for these screens from PLAN.md §7.1 (and the motion screenshots in design/).
Open the Doctor search and Doctor profile screenshots in design/ (see design/README.md): all states, desktop + mobile, light + dark. Describe each layout in your plan. Build with our tokens and shared/ui, not by copying pixels.
Build per PLAN.md §4, §6.1, §6.2, §6.3: generateSlots with the full unit test suite including both DST cases, nextAvailableSlot, search with nuqs URL state and streamed results, layout-matching skeletons, empty state, cached profile with cache tags, the week strip + time chip slot picker (keyboard radiogroups, accessible names) with Storybook stories for every state, and the view transition from card to profile.
When done, screenshot each page with Playwright at the same viewport sizes and compare it with the design/ screenshots side by side; list and fix every difference.
Update docs/progress.md. Plan first, wait for approval.
```
**Done when:** filters update the URL and survive back/refresh, DST tests pass, slot picker fully keyboard-usable, axe clean, matches the design/ screenshots.

---

### Phase 4 — Booking
**Prompt:**
```
Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md. We're doing Phase 4 (booking).
Include the Motion and Lottie moments for these screens from PLAN.md §7.1 (and the motion screenshots in design/).
Open the Booking dialog screenshots in design/ (form, validation error, slot taken, success; desktop + mobile, light + dark). When done, compare your screenshots with them and fix differences.
Build per PLAN.md §6.4: bookAppointmentAction (Zod, session, role, policies, map Postgres 23P01 to SLOT_TAKEN), the intercepting-route modal plus full page, useActionState form with inline errors and focused error summary, the "just taken" state with 3 alternative slots and an aria-live message, and the confirmation view.
Add Playwright journeys 1 (find and book) and 4 (two browser contexts book the same slot: exactly one succeeds), both with axe checks. Run journey 4 ten times and show me it passes every time.
Write ADR 0005. Update docs/progress.md. Plan first, wait for approval.
```
**Done when:** you can book from the profile; opening two windows and booking the same slot shows "just taken" in one.

---

### Phase 5 — My appointments, reschedule, cancel, calendar, email
**You first (optional):** Resend account + `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`. Skip it and emails go to `/demo/outbox`.

**Prompt:**
```
Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md. We're doing Phase 5.
Include the Motion and Lottie moments for these screens from PLAN.md §7.1 (and the motion screenshots in design/).
Open the My appointments screenshots in design/ (list, under-24h state, cancel dialog, reschedule sheet, toast, empty state; desktop + mobile, light + dark). When done, compare your screenshots with them and fix differences.
Build per PLAN.md §6.5 and §6.7: tabs, optimistic cancel and reschedule with rollback and Sonner toasts, version-based concurrency on reschedule, the 24-hour CANCELLATION_WINDOW_CLOSED rule in the UI and actions, the .ics route with a unit-tested generator, React Email templates, the outbox fallback and /demo/outbox page, and the hourly reminder cron route protected by CRON_SECRET.
Add Playwright journeys 2 (reschedule) and 3 (cancel + blocked within 24h) with axe checks.
Update docs/progress.md. Plan first, wait for approval.
```
**You after:** download one `.ics` and import it into Google Calendar and Apple Calendar.

**Done when:** cancel/reschedule feel instant, a forced failure rolls back with a toast, `.ics` imports cleanly.

---

### Phase 6 — Doctor portal
**Prompt:**
```
Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md. We're doing Phase 6 (doctor portal).
Include the Motion and Lottie moments for these screens from PLAN.md §7.1 (and the motion screenshots in design/).
Open the doctor portal screenshots in design/ (today timeline, week grid, mobile agenda, appointment side sheet, availability editor, time off, impact warning; light + dark). When done, compare your screenshots with them and fix differences.
Build per PLAN.md §6.6: today and week views, side sheet with cancel-with-reason (sends the patient an email), weekly availability editor with validation, slot length, time off with the impact preview, and cache-tag invalidation so the public profile updates immediately.
Add Playwright journey 5 (doctor adds time off, slot disappears from the public profile) with axe checks.
Update docs/progress.md. Plan first, wait for approval.
```
**Done when:** changing hours as the doctor changes the patient-facing slots right away.

---

### Phase 7 — Hardening
**You first (optional):** Sentry project → `SENTRY_DSN` (and auth token for source maps) in `.env.local`.

**Prompt:**
```
Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md. We're doing Phase 7 (hardening).
Implement PLAN.md §8 completely: Sentry with source maps (no personal data), Speed Insights, strict CSP with nonces and security headers in proxy.ts, rate limiting on booking and demo login, nightly demo reset cron, integration tests in CI with a Postgres service, Lighthouse CI budgets on /, /doctors and /doctors/[slug], bundle-size budgets, all GitHub Actions pinned by SHA, least-privilege workflow permissions. Check that no Lottie or animation code is in the first-load JS of / and /doctors.
Then do an accessibility audit: list everything a keyboard-only and screen-reader user would hit on the 5 journeys, and fix it. Give me a short manual test script for VoiceOver/NVDA so I can verify.
Write ADR 0008. Update docs/progress.md. Plan first, wait for approval.
```
**You after:** do the keyboard-only pass and the screen-reader pass yourself using Claude's script.

**Optional stretch prompt (only if you want it):**
```
Add English and German with next-intl (all UI text, dates and times formatted with Intl for the active locale) and a ⌘K command palette per PLAN.md §6.9. Plan first.
```

**Done when:** every gate in PLAN.md §8 is required and green on the PR.

---

### Phase 8 — Deploy and showcase
**You first — set up hosting (Claude can't create accounts for you):**
1. **Neon:** create project `termio` (region Frankfurt `eu-central-1`) → copy the pooled connection string.
2. **Vercel:** Import the GitHub repo, install the Neon integration (preview database branches), turn **off** automatic production deployments (deploy.yml does them), create a Vercel token and add `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` and the production `DATABASE_URL` as secrets in a GitHub environment named `production`. Then → add env vars: `DATABASE_URL`, `BETTER_AUTH_SECRET` (new one for prod), `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` (your prod URL), `CRON_SECRET`, plus `RESEND_API_KEY` / `EMAIL_FROM` / `SENTRY_DSN` if used.
3. Run the migrations + seed against Neon once (Claude will give you the exact command).
4. Optional: add your custom domain in Vercel.

**Prompt:**
```
Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md. We're doing Phase 8 (deploy and showcase).
1. Prepare deployment per PLAN.md §17 CD: deploy.yml (migrate → vercel build/deploy --prebuilt --prod → Playwright smoke test → rollback on failure), Vercel previews with Neon branch databases, vercel.json cron jobs (hourly reminders, nightly demo reset), a production migration + seed command I can run against Neon, and a deployment checklist. Tell me exactly which env vars to set in Vercel — never ask me for their values.
2. After I confirm the site is live at <your URL>: re-measure using the exact method in docs/baseline-2021.md (Lighthouse, JS size, axe, tests, build time) and produce the before/after table.
3. Write the README using PLAN.md §10 (with a Mermaid architecture diagram, badges, live link), docs/case-study.md using §11, and capture screenshots (light + dark, desktop + mobile) into docs/images/.
4. Finalise CHANGELOG.md for v2.0.0 and draft the GitHub Release notes (I will create the tag and release).
5. Give me the 2-minute video script and 30-second pitch from §11 filled in with the real numbers.
Update docs/progress.md. Plan first, wait for approval.
```
**You after:**
- Record the 2-minute video (Loom or OBS) → link it in README.
- Repo settings: description, website URL, topics.
- GitHub profile: pin `erlangen-cricket-club`, `ecc-app`, `termio` first; unpin `tool-support`; update profile README.
- Post on LinkedIn: "How one line of SQL made double-booking impossible".

**Done when:** a stranger can open the live link, click "Try as patient", book a slot, and understand the project from the README in 5 minutes.

---

## Part D — Helper prompts (use any time)

### D1. Review before PR
```
Review all changes on this branch against AGENTS.md and the phase's "Done when" in docs/PLAN.md. Check: naming conventions, import boundaries, every Server Action validates input + auth + ownership, loading/empty/error states exist, accessibility, no hard-coded colours or spacing, tests cover the new logic. Run pnpm typecheck, lint, test and test:e2e. List problems by severity, then fix them.
```

### D2. Open PR
```
Commit any remaining work with conventional commits (no AI attribution), add the CHANGELOG entry, push the branch, and open a PR with gh using .github/pull_request_template.md: conventional PR title, summary, Closes #<issue>, screenshots of changed screens (light/dark), how to test, "Done when" checklist, new dependencies and why, ADRs added.
```

### D3. Page doesn't match the design
```
Open design/<file name>.png and take a Playwright screenshot of <local URL> at the same viewport size and theme. Compare them side by side. List every difference (spacing, type size/weight, colour, radius, shadow, states, mobile layout) and fix them using our tokens only.
```

### D4. Handoff (session too long or confused)
```
Stop. Update docs/progress.md with: what's done in this phase, what's in progress (files and exact next step), decisions made, open questions, and any failing tests. Then tell me it's safe to start a new session.
```
New session then starts with: `Read CLAUDE.md, AGENTS.md, docs/PLAN.md and docs/progress.md, and continue Phase <N> from the handoff notes. Plan first.`

### D5. CI is failing
```
Use gh to read the failing CI run logs for this PR. Find the root cause (not the symptom), fix it, and explain what happened. Do not skip, disable or loosen any test or budget.
```

### D6. Bug found
```
Bug: <what you did, what you expected, what happened>. First write a failing test that reproduces it, then fix it, then show the test passing.
```

### D7. Something feels off in the architecture
```
Explain how <feature> is structured right now (files, data flow, where validation and auth happen). Compare it with the rules in AGENTS.md and PLAN.md §2. Suggest improvements but don't change code until I approve.
```

---

## Part E — Rules for you (the reviewer)
- Approve plans, not just code. Most mistakes are cheaper to catch in the plan.
- Never paste passwords, API keys or secrets into the chat. Put them in `.env.local` or Vercel yourself.
- Don't let a phase end with failing tests "to fix later".
- Read every PR diff before merging — you'll be asked about this code in interviews.
- If Claude wants to add a dependency or change the architecture, ask "why, and what's the alter
