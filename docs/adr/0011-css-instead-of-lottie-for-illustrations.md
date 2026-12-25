# 0011: Animate illustrations with CSS instead of Lottie

- Status: accepted
- Date: 2026-12-25

## Context

The plan called for Lottie animations on eight screens, and the foundation added a wrapper around the dotLottie player. By the time the screens were built, three small moments were left: the check mark on a confirmed booking, the calendar on an empty list, and the digits on the 404 page.

The player renders with a WebAssembly file of 1.2 MB (about 490 KB compressed), more than twice the JavaScript of the search page. It downloads only when an animation is shown, so on a slow phone the check mark would appear after the text it belongs to. It also needs `'wasm-unsafe-eval'` in the Content Security Policy (ADR 0009).

## Decision

- The three moments are CSS keyframes on the shapes from the design, with tokens in `globals.css` and the existing motion durations.
- Each plays once and ends on the designed picture. They run only under `prefers-reduced-motion: no-preference`.
- The Lottie player, its wrapper and `'wasm-unsafe-eval'` are removed.

## Alternatives

- **Keep Lottie, loaded on demand:** richer illustrations are possible, but these are circles, a tick and three digits.
- **Motion for React:** already in the project, but it would turn server-rendered markup into client components for effects CSS can do.

## Consequences

- The animations start with the first paint and cost no JavaScript.
- A future detailed illustration needs a new decision, and probably an animated SVG first.
