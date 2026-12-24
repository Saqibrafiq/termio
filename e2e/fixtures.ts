import {
  expect,
  test as base,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
} from '@playwright/test';

export * from '@playwright/test';

/**
 * A random visitor address from the 198.18.0.0/15 benchmarking range. The demo login is
 * rate-limited per address (RATE_LIMITS.demoLogin), so each test signs in as its own visitor
 * instead of every test sharing 127.0.0.1.
 */
export function createVisitorAddress(): string {
  const third = Math.floor(Math.random() * 256);
  const fourth = 1 + Math.floor(Math.random() * 254);
  return `198.${18 + Math.floor(Math.random() * 2)}.${third}.${fourth}`;
}

/**
 * `test` with a context that sends its own visitor address on every request, and that fails
 * the test when the browser reports a Content Security Policy violation on any page.
 */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.setExtraHTTPHeaders({ 'x-forwarded-for': createVisitorAddress() });
    const violations: string[] = [];
    context.on('console', (message) => {
      if (message.type() === 'error' && message.text().includes('Content Security Policy')) {
        violations.push(message.text());
      }
    });
    await use(context);
    expect(violations, 'Content Security Policy violations').toEqual([]);
  },
});

/** A second browser context in a test, as another visitor with their own address. */
export function newVisitorContext(
  browser: Browser,
  options: BrowserContextOptions = {},
): Promise<BrowserContext> {
  return browser.newContext({
    ...options,
    extraHTTPHeaders: { ...options.extraHTTPHeaders, 'x-forwarded-for': createVisitorAddress() },
  });
}
