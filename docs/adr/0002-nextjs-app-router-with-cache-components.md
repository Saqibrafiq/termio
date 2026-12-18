# 0002: Next.js 16 App Router with Cache Components

- Status: accepted
- Date: 2026-12-18

## Context

Termio needs server-side business rules (booking, cancellation windows, role checks), a fast public search and profile, streaming results, and mutations that feel instant. It is built and maintained by one person, so the stack should keep frontend and backend in one codebase and one deployment.

## Decision

Use Next.js 16 (16.5.3) with the App Router, Turbopack, React 19 with the React Compiler, and `cacheComponents: true`:

- Server Components by default; `"use client"` only on interactive leaves.
- Reads in server-only query modules, writes through Server Actions with typed results (ADR 0005).
- Public pages use `"use cache"` with cache tags (`doctor:<id>`) and are invalidated after mutations.
- `proxy.ts` only for cheap redirects; real authorization happens in pages and actions.

### TypeScript version

The plan asks for TypeScript 7 if stable. TypeScript 7.1.2 is stable, but it is the native compiler and does not yet provide the JavaScript API that `typescript-eslint` (supports `<6.1`) and Next.js type checking rely on. We use **TypeScript 6.0.3** and will move to 7 when those tools support it.

## Alternatives

- **Vite SPA + separate API (Hono or Fastify):** clear separation, but two deployments, manual data fetching and caching, and no server rendering for the public pages.
- **Remix / React Router 7 framework mode:** strong data loading model, but fewer built-in caching primitives for the public search and profile pages.
- **Next.js without Cache Components:** simpler mental model, but loses partial prerendering and fine-grained cache invalidation that keep `/doctors` and `/doctors/[slug]` fast.

## Consequences

- One repository and one Vercel deployment for UI, actions, cron routes and email rendering.
- The team must follow the caching rules carefully: dynamic data (availability, sessions) must stay outside cached scopes.
- Next.js 16 APIs (`proxy.ts`, `updateTag`, `refresh`) are new; docs are checked before use (AGENTS.md).
