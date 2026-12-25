import { expect, test } from './fixtures';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

test('the landing page has no serious accessibility violations in either theme', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Book a doctor in under a minute.',
  );
  await expectNoSeriousAccessibilityViolations(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expectNoSeriousAccessibilityViolations(page);
});

test('"Try as patient" opens the doctor search without a login page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try as patient' }).click();
  await expect(page).toHaveURL(/\/doctors$/, { timeout: 15_000 });
});

test('"Try as doctor" opens the schedule', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try as doctor' }).click();
  await expect(page).toHaveURL(/\/doctor$/, { timeout: 15_000 });
});

test('the header links lead to the sections', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) {
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('menuitem', { name: 'How it’s built' }).click();
    await expect(page.getByRole('menu')).toBeHidden();
  } else {
    await page
      .getByRole('navigation')
      .getByRole('link', { name: 'How it’s built' })
      .first()
      .click();
  }
  await expect(page).toHaveURL(/#how-its-built$/);
  await expect(page.getByRole('heading', { name: 'Small, typed and tested.' })).toBeInViewport();
});
