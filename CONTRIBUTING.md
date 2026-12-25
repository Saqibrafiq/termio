# Contributing

Thanks for your interest. The conventions are below; lasting decisions are recorded in [docs/adr](docs/adr).

## Setup

Requirements: Node 24 (see `.nvmrc`), pnpm 10 (`corepack enable`), Docker.

```bash
pnpm install          # also installs the git hooks (lefthook)
cp .env.example .env.local  # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
docker compose up -d  # Postgres on host port 5433 (dev and test databases)
pnpm db:setup         # apply migrations and load the demo data
pnpm dev
```

## Checks

```bash
pnpm typecheck        # TypeScript
pnpm lint             # Oxlint + import boundaries
pnpm format:check     # Prettier
pnpm test             # Vitest unit tests
pnpm test:int         # Vitest integration tests against Postgres (docker compose up -d)
pnpm build            # production build; reads the doctors from the database (pnpm db:setup)
pnpm test:e2e         # Playwright against that build
pnpm check:bundle-size # first-load JavaScript limits, after a build
```

CI runs the same checks on every pull request. After a merge, `main` is released automatically ([docs/deployment.md](docs/deployment.md)).

## Branches and commits

- Branch from `main`: `type/short-description`, for example `feat/booking-flow`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): imperative, lowercase subject, no period, at most 72 characters, for example `feat(booking): show alternative slots when a slot is taken`.
- The `commit-msg` hook checks the format and rejects AI attribution lines.
- Keep pull requests small (under about 400 changed lines), fill in the template, and add a `CHANGELOG.md` entry under `## [Unreleased]`.
- Pull requests are squash-merged after CI is green.

## Conventions

- **Architecture:** `src/app` (routes) → `src/features/<name>` → `src/shared/<area>`. Features never import each other, and code outside a feature imports only its `index.ts` or `server.ts`. Lint enforces this ([ADR 0006](docs/adr/0006-feature-folders-with-enforced-import-boundaries.md)).
- **UI:** use `shared/ui` components and design tokens only: no raw colours, spacing on the 4px grid, WCAG 2.2 AA, and loading, empty and error states for async UI.
- **Naming:** kebab-case files, PascalCase components, verb-first functions, Server Actions end in `Action`, booleans start with `is`/`has`/`can`/`should`.
- **Database:** change `src/shared/db/schema.ts`, then `pnpm db:generate` for a migration; hand-written SQL goes in a `drizzle-kit generate --custom` migration. Times are stored in UTC and computed with Temporal ([ADR 0004](docs/adr/0004-utc-ranges-local-rules-and-temporal.md)); double-booking is blocked by exclusion constraints ([ADR 0003](docs/adr/0003-prevent-double-booking-with-exclusion-constraint.md)).
- **Tests:** new logic gets unit tests, new actions get integration tests, new user flows get a Playwright test with an axe check. Tests are deterministic (fixed seed, injected `now`).
- **Authorship:** commits are authored by the repository owner. No AI attribution in commits, PR titles or bodies, code or docs; the `commit-msg` hook and CI reject it.
