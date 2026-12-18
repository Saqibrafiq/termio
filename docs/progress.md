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
- `git push origin master --tags`. Note: the default branch is `master`; PLAN.md says `main`. Rename it on GitHub (Settings → Branches) and locally (`git branch -m master main`) if you want to match the plan.
- Rename the repo on GitHub to `termio`, update the remote, set description and topics.
- Consider revoking the committed dummyapi.io `APP_ID` (it stays in git history).
- Install the GitHub CLI (`gh`). PR steps from Phase 1 onwards need it.

### Open questions
- Lighthouse numbers are single runs. Should Phase 8 use the median of 3 runs for both before and after? (Would need re-measuring the baseline the same way.)
- The `design/` folder has no foundations page (colours, type, motion) and no dark screenshots for landing, login, booking or 404/error. Phase 1 will list the gaps in detail.
