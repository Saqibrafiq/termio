/**
 * Makes an element that isn't a control (a heading, the main region) a place focus can go. It
 * stays out of the tab order and shows no ring (see `data-focus-target` in globals.css).
 */
export function prepareFocusTarget<T extends HTMLElement>(element: T | null): T | null {
  if (!element) return null;
  if (!element.hasAttribute('tabindex')) element.tabIndex = -1;
  element.dataset.focusTarget = '';
  return element;
}

/** The page's `<main>`, ready to receive focus. */
export function getMainFocusTarget(): HTMLElement | null {
  return prepareFocusTarget(document.getElementById('main'));
}

/**
 * For when the control someone just used disappears (a dismissed notice, a removed row): without
 * this the browser drops focus, and keyboard and screen-reader users start again at the top.
 */
export function moveFocusTo(element: HTMLElement | null) {
  prepareFocusTarget(element)?.focus({ preventScroll: true });
}
