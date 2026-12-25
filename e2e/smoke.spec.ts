import { expect, test } from './fixtures';

/**
 * The few things that must work after a deployment. Runs with the other end-to-end tests, and
 * against the deployed site before and after it goes live (playwright.smoke.config.ts), so it
 * makes no assumptions about other bookings.
 */

test.beforeEach(async ({ context, baseURL }) => {
  // Vercel protects new versions until they go live. Trade the secret for a cookie, so later
  // requests, some to other hosts, don't carry it.
  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (!secret || !baseURL) return;
  await context.request.get(baseURL, {
    headers: { 'x-vercel-protection-bypass': secret, 'x-vercel-set-bypass-cookie': 'true' },
  });
});

test('smoke: the landing page and the search work', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Try as patient' }).first()).toBeVisible();
  await page.goto('/doctors');
  await expect(page.getByRole('heading', { name: '36 doctors' })).toBeVisible();
});

test('smoke: a patient books an appointment', async ({ page }, testInfo) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as patient' }).click();
  await expect(page).toHaveURL(/\/doctors$/);

  // Another doctor per project, so parallel runs never want the same time.
  await page.goto('/doctors?sort=name');
  await page
    .getByRole('region', { name: /doctors?$/ })
    .filter({ visible: true })
    .getByRole('article')
    .nth(testInfo.project.name === 'mobile' ? 7 : 6)
    .getByRole('link', { name: /^\d{2}:\d{2} on \w+day/ })
    .last()
    .click();
  await page
    .getByRole('link', { name: /^Continue with / })
    .filter({ visible: true })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Confirm your appointment' });
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', { name: 'Book appointment' }).click();
  await expect(page.getByRole('heading', { name: 'You’re booked.' })).toBeVisible();
});

test('smoke: the demo doctor sees their day', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as doctor' }).click();
  await expect(page).toHaveURL(/\/doctor$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
