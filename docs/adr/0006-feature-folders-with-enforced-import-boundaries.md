# 0006: Feature folders with enforced import boundaries

- Status: accepted
- Date: 2026-12-18

## Context

The app has several domains (doctors, availability, booking, appointments, schedule, auth, notifications) used by two roles. Without rules, a codebase like this drifts into components importing each other's internals, which makes changes risky and code hard to explain in a review.

## Decision

Organise code as `src/app` (routes, thin) → `src/features/<name>` → `src/shared/<area>`, with dependencies pointing inward only (PLAN.md §2):

- `app/` may import `shared/` and only a feature's public files: `index.ts` (client-safe) and `server.ts` (server-only).
- A feature may import `shared/` and its own files. Features never import each other; they are composed in `app/`, or the common part moves to `shared/`.
- `shared/` imports only `shared/`.

The rules are enforced by `eslint-plugin-boundaries` 7 (`boundaries/dependencies` with element types `app`, `feature`, `shared` and `fileInternalPath` for entry points), with `eslint-import-resolver-typescript` so `@/` imports are classified. CI fails on any violation. In Phase 1, a deliberately bad import in each direction (deep import from `app/`, feature → feature, `shared/` → feature) was shown to fail lint.

## Alternatives

- **Layer folders** (`components/`, `hooks/`, `services/`): familiar, but one domain spreads across many folders and nothing stops cross-domain coupling.
- **`no-restricted-imports` patterns only:** no plugin needed, but cannot express "same feature is allowed, other features are not".
- **Monorepo packages per feature:** strongest isolation, but too much tooling overhead for one app.

## Consequences

- Each feature has a small, explicit public surface that is easy to review and test.
- Sometimes code must be moved to `shared/` before two features can use it; that is intended.
- Oxlint has no boundary rule yet, so ESLint stays in the toolchain for this rule and the React Compiler rules only.
