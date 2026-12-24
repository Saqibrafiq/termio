# 0010: Page size budgets, and doctor profiles prerendered at build time

- Status: accepted
- Date: 2026-12-24

## Context

The plan sets a starting budget of 120 KB (gzip) of first-load JavaScript for `/` and `/doctors`, to be adjusted after measuring. React and the Next.js runtime alone are about 127 KB, so no page can meet it. Before this change `/` loaded 173 KB and `/doctors` 315 KB, much of it menus, sheets and a calendar that most visitors never open.

The doctor profile was rendered from a shell shared by all doctors. Its title, description and main text streamed in afterwards, which put the title and description outside `<head>` and made the largest paint wait for all scripts in Lighthouse's model (up to 5.1 s on a simulated phone).

## Decision

- **Popups load on first use.** The button is a plain element that never changes; its menu, popover or sheet is fetched on hover or focus and opens as soon as it arrives (`shared/ui/use-lazy-popup.ts`). Toasts load after hydration.
- **Budgets** are the measured size plus about 5%, checked by `scripts/check-bundle-size.js` in CI: `/` 183 KB, `/doctors` 229 KB, `/doctors/[slug]` 246 KB. Raising one needs a reason in the pull request.
- **Profiles are prerendered** with `generateStaticParams`. The cached profile is in the first bytes of the response; only the availability streams in.
- **Lighthouse CI** checks the same three pages, and the median of three runs has to pass.

## Alternatives

- **Keep 120 KB:** it would fail on every pull request, so it would protect nothing.
- **Swap a placeholder button for the real one once it has loaded:** simpler, but the swap drops keyboard focus and can lose a click.
- **Turn off streamed metadata for all visitors:** fixes the `<head>`, but gives up the prerendered shell.

## Consequences

- `pnpm build` needs a migrated and seeded database. In a deployment, migrations and the first seed run before the build.
- Profile changes still show at once: they invalidate the `doctor:<id>` tag, also for prerendered pages. A doctor added later is rendered on the first visit.
- The first hover or focus on a menu button costs one small request.
