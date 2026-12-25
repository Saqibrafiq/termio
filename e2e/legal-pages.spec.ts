import { expect, test } from './fixtures';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

test('the privacy page is linked in the footer and on the login page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await expectNoSeriousAccessibilityViolations(page);

  await page.goto('/login');
  await expect(page.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
});

test('without an address there is no Impressum and no link to it', async ({ page }) => {
  // The tests build the app without the operator's details.
  await page.goto('/');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Impressum' })).toHaveCount(
    0,
  );
  await page.goto('/impressum');
  await expect(
    page.getByRole('heading', { level: 1, name: 'This page took the day off.' }),
  ).toBeVisible();
});
