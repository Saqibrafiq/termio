# 0001: Rebuild instead of incremental migration

- Status: accepted
- Date: 2026-12-18

## Context

The 2021 version (tag `v1-2021`) is a Create React App 4 project with React 17, Material UI 4, Redux and moment. `docs/baseline-2021.md` records its state: `npm ci` fails on a stale lockfile, the build needs a legacy OpenSSL flag, 288 known vulnerability advisories, no tests, 8 known bugs, and a doctors API that no longer exists. Appointments live only in browser memory, so there is no server, database or authentication to keep.

The goal is a product with real availability, conflict-free booking, two roles and full test coverage (PLAN.md §0).

## Decision

Start a new app on `main` and keep the old code only as history and as the tag `v1-2021`. Reuse nothing but the product idea and the lessons in the bug list.

## Alternatives

- **Migrate step by step** (CRA → Vite → Next.js, then add a backend): keeps the app running at each step, but almost every file would be replaced anyway (UI library, state management, data source, routing), and each step would carry the old bugs forward.
- **Fix the old app in place:** cheaper, but cannot add server-side booking rules, a database constraint or authentication without a new architecture.

## Consequences

- The history and the baseline numbers make a clear before/after story for the case study.
- No running version exists between Phase 0 and the first deploy; this is acceptable for a portfolio project.
- The old dependencies and the committed `APP_ID` stay in git history; the key should be revoked at the provider.
