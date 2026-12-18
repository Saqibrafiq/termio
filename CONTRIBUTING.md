# Contributing

Thanks for your interest. The conventions live in [AGENTS.md](AGENTS.md) and the plan in [docs/PLAN.md](docs/PLAN.md).

## Setup

Requirements: Node 24 (see `.nvmrc`), pnpm 10 (`corepack enable`), Docker (from Phase 2).

```bash
pnpm install          # also installs the git hooks (lefthook)
cp .env.example .env.local
pnpm dev
```

## Checks

```bash
pnpm typecheck        # TypeScript
pnpm lint             # Oxlint + import boundaries
pnpm format:check     # Prettier
pnpm test             # Vitest
pnpm build && pnpm test:e2e   # Playwright against the production build
```

CI runs the same checks on every pull request.

## Branches and commits

- Branch from `main`: `type/short-description`, for example `feat/booking-flow`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): imperative, lowercase subject, no period, at most 72 characters, for example `feat(booking): show alternative slots when a slot is taken`.
- The `commit-msg` hook checks the format and rejects AI attribution lines.
- Keep pull requests small (under about 400 changed lines), fill in the template, and add a `CHANGELOG.md` entry under `## [Unreleased]`.
- Pull requests are squash-merged after CI is green.
