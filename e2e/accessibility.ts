import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from './fixtures';

/**
 * Base UI wraps open popups (menus, dialogs) in focus-guard sentinels: invisible,
 * aria-hidden spans with tabindex="0" that immediately move focus back into the
 * popup. They never keep focus or reach the accessibility tree, but axe reports
 * them under aria-hidden-focus and focusable-not-tabbable. Only these sentinels
 * are excluded; the popup itself and the rest of the page are still checked.
 */
const FOCUS_GUARD_SELECTOR = '[data-base-ui-focus-guard]';

/** Fails the test on any serious or critical axe violation. */
export async function expectNoSeriousAccessibilityViolations(page: Page) {
  // While navigating, Next.js removes the old title a few milliseconds before adding the new one.
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page }).exclude(FOCUS_GUARD_SELECTOR).analyze();
  const seriousViolations = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical',
  );
  expect(seriousViolations).toEqual([]);
}
