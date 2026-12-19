import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

function results(page: Page) {
  return page.getByRole('region', { name: /doctors?$/ }).filter({ visible: true });
}

function doctorCards(page: Page) {
  return results(page).getByRole('article');
}

/** Filters update the URL before the new results arrive, so poll until every card matches. */
async function expectEveryCardToContain(page: Page, texts: string[]) {
  await expect
    .poll(async () => {
      const contents = await doctorCards(page).allTextContents();
      return (
        contents.length > 0 &&
        contents.every((content) => texts.every((text) => content.includes(text)))
      );
    })
    .toBe(true);
}

test('the hero search finds a doctor by name', async ({ page }) => {
  await page.goto('/doctors');
  const search = page.getByRole('search', { name: 'Search doctors' });
  await search.getByRole('searchbox', { name: 'What' }).fill('Hoffmann');
  await search.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/\?query=Hoffmann$/);
  await expect(doctorCards(page)).toHaveCount(1);
  await expect(doctorCards(page).first()).toContainText('Dr. Lena Hoffmann');
});

test.describe('on larger screens', () => {
  test.skip(({ isMobile }) => isMobile, 'Desktop filters');

  test('the hero search narrows by city and time', async ({ page }) => {
    await page.goto('/doctors');
    const search = page.getByRole('search', { name: 'Search doctors' });
    await search.getByLabel('Where').selectOption('Munich');
    await search.getByLabel('When').selectOption({ label: 'This week' });
    await search.getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/city=Munich/);
    await expect(page).toHaveURL(/thisWeek=true/);
    // Late in the week (or at the weekend) no doctor may have time left: then the empty state
    // shows. Otherwise every result is in Munich.
    await expect
      .poll(async () => {
        const contents = await doctorCards(page).allTextContents();
        if (contents.length === 0) {
          return page.getByRole('heading', { name: 'No doctors match these filters' }).isVisible();
        }
        return contents.every((content) => content.includes('Munich'));
      })
      .toBe(true);
  });

  test('filter menus apply at once and Reset clears them', async ({ page }) => {
    await page.goto('/doctors');
    await page.getByRole('button', { name: /^Language/ }).click();
    await page.getByRole('menuitemcheckbox', { name: 'Turkish' }).click();
    await expect(page).toHaveURL(/language=tr/);
    // The menu stays open to pick more languages.
    await expect(page.getByRole('menuitemcheckbox', { name: 'Turkish' })).toBeChecked();
    await expectNoSeriousAccessibilityViolations(page);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /^Insurance/ }).click();
    await page.getByRole('menuitemradio', { name: 'Private' }).click();
    await expect(page).toHaveURL(/insurance=private/);
    await expect(page.getByRole('button', { name: 'Insurance Private' })).toBeVisible();
    await expectEveryCardToContain(page, ['Turkish', 'Private']);

    await page.getByRole('switch', { name: 'Available this week' }).click();
    await expect(page).toHaveURL(/thisWeek=true/);

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page).toHaveURL(/\/doctors$/);
    await expect(results(page).getByRole('heading', { name: '36 doctors' })).toBeVisible();
  });
});

test.describe('on phones', () => {
  test.skip(({ isMobile }) => !isMobile, 'Phone filter sheet');

  test('the filter sheet applies its choices together', async ({ page }) => {
    await page.goto('/doctors');
    await page.getByRole('button', { name: 'Filters' }).click();
    const sheet = page.getByRole('dialog', { name: 'Filters' });
    await sheet.getByLabel('City').selectOption('Munich');
    await sheet.getByRole('button', { name: 'Turkish' }).click();
    await expect(sheet.getByRole('button', { name: 'Turkish' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expectNoSeriousAccessibilityViolations(page);
    // Nothing changes until the choices are applied.
    await expect(page).toHaveURL(/\/doctors$/);

    await sheet.getByRole('button', { name: 'Show doctors' }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/language=tr/);
    await expect(page).toHaveURL(/city=Munich/);
    await expect(page.getByRole('button', { name: 'Filters 2 active' })).toBeVisible();
  });
});
