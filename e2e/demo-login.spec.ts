import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

async function continueAs(page: Page, role: 'patient' | 'doctor') {
  await page.goto('/login');
  await page.getByRole('button', { name: `Continue as ${role}` }).click();
}

test('the login page offers both demo roles without passwords', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to the demo');
  await expect(page.getByRole('button', { name: 'Continue as patient' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue as doctor' })).toBeVisible();
  await expect(page.getByLabel(/password/i)).toHaveCount(0);
  await expectNoSeriousAccessibilityViolations(page);
});

test('continuing as a patient creates a demo patient and opens the doctor search', async ({
  page,
}) => {
  await continueAs(page, 'patient');
  await expect(page).toHaveURL(/\/doctors$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Find a doctor');
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  // Next keeps the previous route (/login, which shows an example name) hidden in the DOM,
  // so only visible matches count.
  await expect(page.getByText(/^\S+ \S+ \(Demo\)$/).filter({ visible: true })).toHaveCount(1);
  await expectNoSeriousAccessibilityViolations(page);
});

test('continuing as a doctor opens the schedule of Dr. Lena Hoffmann', async ({ page }) => {
  await continueAs(page, 'doctor');
  await expect(page).toHaveURL(/\/doctor$/);
  await expect(page.getByText('Signed in as Dr. Lena Hoffmann.')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
});

test('a patient who opens the doctor portal is sent back to the search', async ({ page }) => {
  await continueAs(page, 'patient');
  await expect(page).toHaveURL(/\/doctors$/);
  await page.goto('/doctor');
  await expect(page).toHaveURL(/\/doctors$/);
});

test('a signed-out visitor who opens the doctor portal is sent to the login', async ({ page }) => {
  await page.goto('/doctor');
  await expect(page).toHaveURL(/\/login$/);
});

test('signing out ends the session', async ({ page }) => {
  await continueAs(page, 'doctor');
  await expect(page).toHaveURL(/\/doctor$/);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/doctor');
  await expect(page).toHaveURL(/\/login$/);
});

test('the demo notice can be dismissed for the rest of the visit', async ({ page }) => {
  await page.goto('/doctors');
  const notice = page.getByRole('complementary', { name: 'Demo notice' });
  await expect(notice).toContainText('Demo with fictional doctors and data. Resets nightly.');
  await notice.getByRole('button', { name: 'Dismiss demo notice' }).click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(notice).toHaveCount(0);
});
