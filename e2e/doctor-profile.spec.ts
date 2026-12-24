import { expect, test, type Page } from '@playwright/test';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

function bookingCard(page: Page) {
  return page.getByRole('region', { name: 'Book an appointment' }).filter({ visible: true });
}

test('journey 1: a patient filters, opens a doctor and picks a time with the keyboard', async ({
  page,
}) => {
  await page.goto('/doctors?specialty=general-practice&language=en');
  const card = page
    .getByRole('region', { name: /doctors?$/ })
    .filter({ visible: true })
    .getByRole('article')
    .first();
  const name = (await card.getByRole('heading', { level: 3 }).textContent()) ?? '';
  await card.getByRole('link', { name, exact: true }).click();

  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  const booking = bookingCard(page);
  await expect(booking.getByRole('radiogroup', { name: 'Day', exact: true })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  // The day strip opens on the first day with free times; arrows move to the next free day.
  const days = booking.getByRole('radiogroup', { name: 'Day', exact: true });
  // Late in the week (a Thursday evening, a holiday) only one day may be left: use next week.
  if ((await days.getByRole('radio', { disabled: false }).count()) < 2) {
    await booking.getByRole('button', { name: 'Next week' }).click();
    await expect(page).toHaveURL(/week=\d{4}-\d{2}-\d{2}/);
  }
  await days.getByRole('radio', { checked: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/);

  // Tab into the times: the first free time takes focus, Space chooses it.
  const times = booking.getByRole('radiogroup', { name: /^Times on / });
  await times.getByRole('radio', { disabled: false }).first().focus();
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(/slot=\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/);
  await expect(times.getByRole('radio', { checked: true })).toHaveCount(1);

  const proceed = booking.getByRole('link', { name: /^Continue with / });
  await expect(proceed).toHaveAttribute('href', /^\/book\/[\w-]+\?slot=/);
  await expectNoSeriousAccessibilityViolations(page);
});

test('a time chip on a search card opens the profile with that time chosen', async ({ page }) => {
  await page.goto('/doctors');
  const chip = page
    .getByRole('region', { name: /doctors?$/ })
    .filter({ visible: true })
    .getByRole('link', { name: /^\d{2}:\d{2} on \w+day/ })
    .first();
  const time = (await chip.textContent())?.trim() ?? '';
  await chip.click();
  await expect(page).toHaveURL(/\/doctors\/[\w-]+\?slot=/);
  const booking = bookingCard(page);
  await expect(
    booking.getByRole('radio', { checked: true, name: new RegExp(`, ${time} to `) }),
  ).toBeVisible();
  await expect(
    booking.getByRole('link', { name: new RegExp(`^Continue with .+, ${time}$`) }),
  ).toBeVisible();
});

test('the week arrows load another week and the back button returns', async ({ page }) => {
  await page.goto('/doctors/lena-hoffmann');
  const booking = bookingCard(page);
  const firstDay = booking
    .getByRole('radiogroup', { name: 'Day', exact: true })
    .getByRole('radio')
    .first();
  const before = await firstDay.getAttribute('aria-label');
  await booking.getByRole('button', { name: 'Next week' }).click();
  await expect(page).toHaveURL(/week=\d{4}-\d{2}-\d{2}/);
  await expect(firstDay).not.toHaveAttribute('aria-label', before ?? '');
  await page.goBack();
  await expect(firstDay).toHaveAttribute('aria-label', before ?? '');
});

test('the profile shows the practice details', async ({ page }) => {
  await page.goto('/doctors/lena-hoffmann');
  await expect(page.getByRole('heading', { name: 'About' })).toBeVisible();
  await expect(page.getByText('Praxis Hoffmann, Hauptstraße 41, 91054 Erlangen')).toBeVisible();
  await expect(page.getByRole('link', { name: /^Get directions/ })).toHaveAttribute(
    'href',
    /^https:\/\/www\.openstreetmap\.org\/search\?query=/,
  );
  await expect(page.getByRole('heading', { name: 'Opening hours' })).toBeVisible();
  await expect(page.getByText('Monday', { exact: true })).toBeVisible();
});

test('an unknown doctor shows the not-found page', async ({ page }) => {
  await page.goto('/doctors/no-such-doctor');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('took the day off');
});
