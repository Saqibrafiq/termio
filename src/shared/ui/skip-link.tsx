/** First focusable element on every page: jumps past the header to `<main id="main">`. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="fixed top-3 left-3 z-50 -translate-y-20 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-on-brand shadow-raised transition-transform duration-(--duration-fast) focus:translate-y-0"
    >
      Skip to main content
    </a>
  );
}
