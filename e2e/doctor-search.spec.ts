import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

function results(page: Page) {
  return page.getByRole('region', { name: /doctors?$/ }).filter({ visible: true });
}

function doctorCards(page: Page) {
  return results(page).getByRole('article');
}

test('the search lists doctors with their next free times', async ({ page }) => {
  await page.goto('/doctors');
  await expect(results(page).getByRole('heading', { name: '36 doctors' })).toBeVisible();
  await expect(doctorCards(page)).toHaveCount(12);
  const firstCard = doctorCards(page).first();
  await expect(firstCard).toContainText('Next free');
  await expect(
    firstCard.getByRole('link', { name: /^\d{2}:\d{2} on \w+day/ }).first(),
  ).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
});

test('a specialty filter lives in the URL and the back button restores the previous results', async ({
  page,
}) => {
  await page.goto('/doctors');
  await page
    .getByRole('navigation', { name: 'Specialties' })
    .getByRole('link', { name: 'Cardiology' })
    .click();
  await expect(page).toHaveURL(/\?specialty=cardiology$/);
  await expect(
    page.getByRole('navigation', { name: 'Specialties' }).getByRole('link', { name: 'Cardiology' }),
  ).toHaveAttribute('aria-current', 'true');
  const cards = doctorCards(page);
  await expect(cards.first()).toContainText('Cardiology');
  for (const card of await cards.all()) await expect(card).toContainText('Cardiology');
  await expectNoSeriousAccessibilityViolations(page);

  await page.goBack();
  await expect(page).toHaveURL(/\/doctors$/);
  await expect(results(page).getByRole('heading', { name: '36 doctors' })).toBeVisible();
});

test('a shared search URL shows the same results', async ({ page }) => {
  await page.goto('/doctors?language=tr&sort=name');
  await expect(doctorCards(page).first()).toBeVisible();
  const names = await doctorCards(page).getByRole('heading', { level: 3 }).allTextContents();
  expect(names.length).toBeGreaterThan(0);
  await page.reload();
  await expect(doctorCards(page).getByRole('heading', { level: 3 })).toHaveText(names);
});

test('sorting by name orders the doctors by family name', async ({ page, isMobile }) => {
  await page.goto('/doctors');
  if (isMobile) {
    await page.getByRole('button', { name: 'Sort by name' }).click();
  } else {
    await page.getByRole('radio', { name: 'Name' }).click();
  }
  await expect(page).toHaveURL(/\?sort=name$/);
  await expect(results(page)).toContainText('Sorted by family name');
  const names = await doctorCards(page).getByRole('heading', { level: 3 }).allTextContents();
  const familyNames = names.map((name) => name.split(' ').at(-1) ?? '');
  expect(familyNames).toEqual(
    familyNames.toSorted((first, second) => first.localeCompare(second, 'de')),
  );
});

test('"Load more" shows the next 12 doctors', async ({ page }) => {
  await page.goto('/doctors');
  await expect(results(page)).toContainText('Showing 12 of 36 doctors');
  await page.getByRole('link', { name: 'Load more doctors' }).click();
  await expect(page).toHaveURL(/\?page=2$/);
  await expect(doctorCards(page)).toHaveCount(24);
  await expect(results(page)).toContainText('Showing 24 of 36 doctors');
});

test('when nothing matches, the empty state offers to widen the search', async ({ page }) => {
  await page.goto('/doctors?specialty=cardiology&language=uk&city=Erlangen');
  await expect(page.getByRole('heading', { name: 'No doctors match these filters' })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await page.getByRole('link', { name: 'Clear all filters' }).click();
  await expect(page).toHaveURL(/\/doctors$/);
  await expect(results(page).getByRole('heading', { name: '36 doctors' })).toBeVisible();
});

test('the hero shows how many appointments are free and the soonest ones', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'The hero summary is shown on larger screens');
  await page.goto('/doctors');
  // Streaming can leave a hidden copy of the badge behind; count only what is shown.
  await expect(
    page.getByText(/^[\d,]+ free appointments (this|next) week$/).filter({ visible: true }),
  ).toBeVisible();
  const nextFree = page.getByRole('region', { name: 'Next free appointments' });
  await expect(nextFree.getByRole('listitem')).toHaveCount(3);
  await expect(nextFree.getByRole('link').first()).toHaveAttribute(
    'href',
    /^\/doctors\/[\w-]+\?slot=/,
  );
});
