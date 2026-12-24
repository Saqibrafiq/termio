# 0009: Content Security Policy without nonces, and rate limits in Postgres

- Status: accepted
- Date: 2026-12-24

## Context

Phase 7 hardens the app before it goes public. The plan asked for a "strict CSP with nonces" and for rate limits on booking and demo login.

Next.js 16 adds nonces while it renders a page on the server. A page whose shell is prerendered (the static landing page, and the Partial Prerendering shells that Cache Components give every route, ADR 0002) has no request at build time, so its scripts cannot carry a nonce. The Next.js CSP guide says so directly: nonce-based CSP needs every page to be rendered per request, and Partial Prerendering is incompatible with it. A hash-based policy doesn't help either: every page inlines its data as `self.__next_f.push(…)` scripts whose content differs from page to page.

Demo login creates a database user per click, and booking runs the slot search and an insert, so both need a limit that holds across server instances.

## Decision

**Content Security Policy**, set for every response in `next.config.ts` from `shared/config/security-headers.ts`:

- `default-src 'self'`. Scripts, styles, images, fonts, connections, workers and frames load from this site only.
- `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'`. Inline scripts are allowed for the page data. WebAssembly is allowed for the Lottie player, which is served from this site. `'unsafe-eval'` is allowed only by the development server.
- `style-src 'self' 'unsafe-inline'`, for the inline styles set by Motion, Base UI and the email previews.
- `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` and `frame-ancestors 'none'`.
- Alongside it: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` that turns off camera, microphone, geolocation, payment, USB and topics, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, HSTS outside development, and no `X-Powered-By`.
- Every end-to-end test fails if the browser reports a CSP violation.

**Rate limits** (limits in `shared/config/policies.ts`, code in `shared/security/rate-limit.ts`):

- Fixed windows in a `rate_limits` table, keyed by `(key, window_start)`. One `INSERT … ON CONFLICT DO UPDATE … RETURNING attempts` counts an attempt atomically, so parallel requests cannot get past the limit.
- Demo login (both roles): 10 sign-ins per visitor address per 10 minutes. Booking: 10 attempts per patient per 10 minutes. A refused attempt returns `RATE_LIMITED` with a message that says how long to wait.
- The visitor address is the first `x-forwarded-for` entry, else `x-real-ip`. It is stored only as an HMAC (keyed with `BETTER_AUTH_SECRET`), never as an IP address.
- Old windows are deleted by the nightly cleanup job.

## Alternatives

- **Nonces on every page (the plan's wording):** the strongest policy against injected scripts. It turns every route into per-request rendering, drops the static landing page and the prerendered shells, raises time to first byte on the pages Lighthouse measures, and needs the root layout restructured under Cache Components. That is too much performance and architecture to give up for a demo with no user-generated HTML.
- **Nonces only on signed-in routes:** those routes still have prerendered shells under Cache Components, so the same limit applies.
- **Subresource Integrity (experimental):** covers external script files, not the inline page data scripts.
- **In-memory or Upstash rate limiting:** memory is per serverless instance, so limits would not hold. Upstash works but adds a service and a secret; Postgres is already there and fast enough for these two actions.

## Consequences

- The policy does not stop an injected inline script. Mitigations: React escapes all rendered text, every input is parsed with Zod, the only raw HTML in the page is a constant theme script, and the email previews render in a sandboxed iframe without scripts. If the app ever renders user-supplied HTML, revisit nonces.
- Static pages and Lighthouse budgets stay as they are.
- `x-forwarded-for` can only be trusted behind a proxy that sets it, as Vercel does. A self-hosted deployment without one would let clients choose their address and get around the demo login limit (booking is limited per patient, so it is unaffected). The end-to-end tests rely on this to give each test its own address.
- `connect-src` gets one extra origin, the Sentry host taken from `NEXT_PUBLIC_SENTRY_DSN`, and only when that variable is set. Speed Insights needs no change: Vercel serves its script and receives its data on this site's own address.
