import { expect, test } from '@playwright/test';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

test('an unknown address shows the not-found page with ways back', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page took the day off.');
  await expect(page.getByRole('link', { name: 'Find a doctor' })).toHaveAttribute(
    'href',
    '/doctors',
  );
  await expect(page.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/');
  await expectNoSeriousAccessibilityViolations(page);
});

test('the skip link is the first stop and jumps to the main content', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard navigation is checked on desktop');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('the theme toggle cycles themes and remembers the choice', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/\bdark\b/);

  await page.getByRole('button', { name: /^Theme: System/ }).click();
  await expect(page.getByRole('button', { name: /^Theme: Light/ })).toBeVisible();
  await page.getByRole('button', { name: /^Theme: Light/ }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await expectNoSeriousAccessibilityViolations(page);

  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(page.getByRole('button', { name: /^Theme: Dark/ })).toBeVisible();

  await page.getByRole('button', { name: /^Theme: Dark/ }).click();
  await expect(html).not.toHaveClass(/\bdark\b/);
});

test('with no stored choice the theme follows the system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
});
