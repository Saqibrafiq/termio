import { expect, test, type Page } from './fixtures';

/**
 * Every screen fits its viewport, from the smallest phones up: nothing makes the page scroll
 * sideways. Runs once (in the desktop project) and resizes the viewport itself.
 */

const WIDTHS = [320, 390, 768, 1024, 1280, 1440];

type Role = 'patient' | 'doctor';

const SCREENS: Array<{ path: string; role?: Role }> = [
  { path: '/' },
  { path: '/login' },
  { path: '/privacy' },
  { path: '/no-such-page' },
  { path: '/doctors', role: 'patient' },
  { path: '/doctors/lena-hoffmann', role: 'patient' },
  { path: '/book/lena-hoffmann', role: 'patient' },
  { path: '/appointments', role: 'patient' },
  { path: '/demo/outbox', role: 'patient' },
  { path: '/doctor', role: 'doctor' },
  { path: '/doctor/week', role: 'doctor' },
  { path: '/doctor/availability', role: 'doctor' },
];

async function signIn(page: Page, role: Role) {
  await page.context().clearCookies();
  await page.goto('/login');
  await page.getByRole('button', { name: `Continue as ${role}` }).click();
  await expect(page).toHaveURL(role === 'doctor' ? /\/doctor$/ : /\/doctors/, {
    timeout: 15_000,
  });
}

/**
 * Waits until the streamed content has replaced its skeletons and the fonts are in. Not
 * "networkidle": on a repeat visit Chromium can leave a finished profile prefetch marked as open.
 */
async function waitForFinalLayout(page: Page) {
  await expect(page.locator('[data-slot="skeleton"]:visible')).toHaveCount(0);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

async function measureSidewaysOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

// One test per screen, so they run in parallel and a failure names its screen.
for (const { path, role } of SCREENS) {
  test(`${path} does not scroll sideways at any width`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Resizes the viewport itself.');
    test.setTimeout(60_000);

    if (role) await signIn(page, role);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await waitForFinalLayout(page);
      expect.soft(await measureSidewaysOverflow(page), `${path} at ${width}px`).toBe(0);
    }
  });
}
