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

async function measureSidewaysOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test('no screen scrolls sideways at any width', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Resizes the viewport itself.');
  test.setTimeout(180_000);

  let signedInAs: Role | undefined;
  for (const screen of SCREENS) {
    if (screen.role && screen.role !== signedInAs) {
      await signIn(page, screen.role);
      signedInAs = screen.role;
    }
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(screen.path);
      await page.waitForLoadState('networkidle');
      expect.soft(await measureSidewaysOverflow(page), `${screen.path} at ${width}px`).toBe(0);
    }
  }
});
