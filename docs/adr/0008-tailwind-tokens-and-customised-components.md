# 0008: Tailwind CSS 4 tokens and customised components on accessible primitives

- Status: accepted
- Date: 2026-12-19

## Context

Termio has a specific visual identity (evergreen brand, amber accent, serif headings, soft surfaces) and must meet WCAG 2.2 AA in light and dark themes. It must not look like a default component-library demo (PLAN.md §7). Interactive widgets (dialogs, sheets, selects, tabs, checkboxes, switches) need correct keyboard and screen-reader behaviour, which is hard to get right by hand.

## Decision

- **Tokens:** colours are CSS variables on `:root` and `.dark` in `src/app/globals.css`, exposed to Tailwind through `@theme inline` (`bg-surface`, `text-brand-700`, …). Values were read from the design screenshots and approved by the owner. Type scale, radii, shadows and motion durations are static `@theme` tokens. Components use tokens only: no raw colours.
- **Contrast is tested:** `src/shared/ui/tokens.test.ts` parses `globals.css` and checks every text pair (4.5:1) and UI pair (3:1) in both themes, so a token change that breaks contrast fails CI.
- **Components:** our own components in `src/shared/ui`, written in the shadcn style (copy-in code, `cva` variants, `cn()` with `tailwind-merge`) and built on **Base UI** (`@base-ui/react`) for interactive widgets. Each component matches its screenshot in `design/` and has a Storybook story with every state, in light and dark.
- **Fonts:** Instrument Serif (display) and Manrope (body) through `next/font`, self-hosted with no layout shift.
- **Dark theme:** a `.dark` class on `<html>` (Tailwind `@custom-variant dark`), so users can override the system setting.

## Alternatives

- **A ready-made styled library (MUI, Chakra, Mantine):** fast to start, but its look and bundle size are hard to change, which is what made the 2021 version look generic.
- **Radix primitives:** proven and stable; Base UI is maintained by the same group of authors, is now stable (1.x), and has a simpler API for the widgets we need. Either would fit; we picked one to avoid mixing.
- **CSS Modules with hand-written tokens:** no build-time utility classes, but more code to keep consistent and no shared variant system.

## Consequences

- Visual changes happen in one place (tokens) and are checked automatically for contrast.
- We own the component code, so upgrades are manual, but nothing changes underneath us.
- Storybook (with `@tailwindcss/vite`, because the app uses the Turbopack Tailwind loader) is needed to review components in isolation.
