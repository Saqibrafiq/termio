import { expect, test } from './fixtures';

/** Menus and calendars load on first use (shared/ui/use-lazy-popup.ts). */

test.skip(({ isMobile }) => isMobile, 'The filter menus are for larger screens.');

test('a filter menu works with the keyboard and gives focus back', async ({ page }) => {
  await page.goto('/doctors');
  const button = page.getByRole('button', { name: /^City/ });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.focus();
  await page.keyboard.press('Enter');

  const menu = page.getByRole('menu', { name: /^City/ });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitemradio', { name: 'All cities' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitemradio', { name: 'Erlangen' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitemradio', { name: 'All cities' })).toBeFocused();
});

test('pressing the button again closes its popup', async ({ page }) => {
  await page.goto('/doctors');
  const button = page.getByRole('button', { name: /^Date/ });
  const dialog = page.getByRole('dialog', { name: 'Choose a date' });
  await button.click();
  await expect(dialog).toBeVisible();
  await button.click();
  await expect(dialog).toBeHidden();
  await button.click();
  await expect(dialog).toBeVisible();
});

test('a press while the popup is loading opens it, and the button keeps focus', async ({
  page,
}) => {
  await page.goto('/doctors');
  await page.waitForLoadState('networkidle');
  await page.route('**/_next/static/chunks/*.js', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  const button = page.getByRole('button', { name: /^Date/ });
  await button.click();
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('dialog', { name: 'Choose a date' })).toBeVisible();
});
