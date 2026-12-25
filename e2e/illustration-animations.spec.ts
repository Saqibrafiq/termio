import { expect, test, type Page } from './fixtures';

/** Names of the CSS animations that run on the page, in the order they start. */
async function recordAnimations(page: Page) {
  await page.addInitScript(() => {
    const names: string[] = [];
    Object.assign(window, { startedAnimations: names });
    document.addEventListener('animationstart', (event) => names.push(event.animationName));
  });
}

function getStartedAnimations(page: Page) {
  return page.evaluate(
    () => (window as unknown as { startedAnimations: string[] }).startedAnimations,
  );
}

async function openEmptyAppointments(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as patient' }).click();
  await expect(page).toHaveURL(/\/doctors/);
  await page.goto('/appointments');
  await expect(page.getByRole('heading', { name: 'No upcoming appointments' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await recordAnimations(page);
});

test.describe('with motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  });

  test('the 404 digits drop in once', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect.poll(() => getStartedAnimations(page)).toEqual(['drop-in', 'drop-in', 'drop-in']);
  });

  test('the calendar rises in when there are no upcoming appointments', async ({ page }) => {
    await openEmptyAppointments(page);
    await expect.poll(() => getStartedAnimations(page)).toContain('fade-up');
  });
});

test('with reduced motion the pictures stand still', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await getStartedAnimations(page)).toEqual([]);
  await openEmptyAppointments(page);
  expect(await getStartedAnimations(page)).toEqual([]);
});
