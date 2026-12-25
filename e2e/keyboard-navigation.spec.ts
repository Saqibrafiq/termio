import { Temporal } from 'temporal-polyfill';
import { expect, test, type Locator, type Page } from './fixtures';

/**
 * The app without a mouse. Nothing here clicks or sets focus from the outside: controls are
 * reached with Tab and used with the keyboard, so a control that can't be reached, or focus
 * that gets lost, fails the test.
 */

const TIME_ZONE = 'Europe/Berlin';
/** Two pages of search results have over 100 links. */
const MAX_TAB_PRESSES = 200;

/** Presses Tab (or Shift+Tab) until the control has focus, as a keyboard user would. */
async function tabTo(page: Page, control: Locator, key: 'Tab' | 'Shift+Tab' = 'Tab') {
  await expect(control).toBeVisible();
  for (let presses = 0; presses < MAX_TAB_PRESSES; presses += 1) {
    await page.keyboard.press(key);
    if (await control.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Pressed ${key} ${MAX_TAB_PRESSES} times without reaching ${String(control)}`);
}

async function tabToAndPress(page: Page, control: Locator, key = 'Enter') {
  await tabTo(page, control);
  await page.keyboard.press(key);
}

async function continueAs(page: Page, role: 'patient' | 'doctor') {
  await page.goto('/login');
  await tabToAndPress(page, page.getByRole('button', { name: `Continue as ${role}` }));
  await expect(page).toHaveURL(role === 'doctor' ? /\/doctor$/ : /\/doctors$/, {
    timeout: 15_000,
  });
  await waitForContent(page);
}

/** Waits until no loading placeholder is left. */
async function waitForContent(page: Page) {
  await expect(page.locator('[data-slot="skeleton"]:visible')).toHaveCount(0);
}

function bookingCard(page: Page) {
  return page.getByRole('region', { name: 'Book an appointment' }).filter({ visible: true });
}

/**
 * Opens a doctor in a later week and chooses a time with the arrow keys. Tests that book use
 * different weeks per project, so they never compete for a time.
 */
async function chooseTime(page: Page, slug: string, weeksAhead: number) {
  const week = Temporal.Now.plainDateISO(TIME_ZONE).add({ weeks: weeksAhead }).toString();
  await page.goto(`/doctors/${slug}?week=${week}`);
  await waitForContent(page);
  const times = bookingCard(page).getByRole('radiogroup', { name: /^Times on / });
  await tabTo(page, bookingCard(page).getByRole('radio', { name: / free times?$/, checked: true }));
  // One tab stop for all times (roving tabindex).
  await tabTo(page, times.locator('[tabindex="0"]'));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(times.getByRole('radio', { checked: true })).toBeFocused();
  await expect(page).toHaveURL(/slot=/);
}

function continueLink(page: Page) {
  return page.getByRole('link', { name: /^Continue with / }).filter({ visible: true });
}

/** Where a control sits compared with what is painted on top of it. */
function isFocusedControlVisible(page: Page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return 'nothing focused';
    const box = element.getBoundingClientRect();
    const isCovered = [0.1, 0.5, 0.9].some((position) => {
      const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height * position);
      return !top || !(element.contains(top) || top.contains(element));
    });
    return isCovered ? `covered: ${element.textContent}` : 'visible';
  });
}

test('a patient finds a doctor, books and cancels with the keyboard only', async ({
  page,
}, testInfo) => {
  test.slow();
  await continueAs(page, 'patient');

  await tabTo(page, page.getByRole('searchbox', { name: 'What' }));
  await page.keyboard.type('Brenner');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/query=Brenner/);
  await tabToAndPress(page, page.getByRole('link', { name: 'Dr. Julia Brenner', exact: true }));
  await expect(page.getByRole('heading', { level: 1, name: 'Dr. Julia Brenner' })).toBeVisible();

  await chooseTime(page, 'julia-brenner', testInfo.project.name === 'mobile' ? 3 : 2);
  await tabToAndPress(page, continueLink(page));
  const dialog = page.getByRole('dialog', { name: 'Confirm your appointment' });
  await expect(dialog.locator(':focus')).toHaveCount(1);

  // Booking without accepting the policy moves focus to the explanation.
  const book = dialog.getByRole('button', { name: 'Book appointment' });
  await tabToAndPress(page, book);
  await expect(page.locator(':focus')).toContainText('There is 1 problem');
  await tabToAndPress(page, dialog.getByRole('checkbox'), 'Space');
  await tabToAndPress(page, book);
  await expect(page.getByRole('heading', { name: 'You’re booked.' })).toBeVisible();
  await expect(page.locator(':focus')).toContainText('You’re booked.');
  await tabToAndPress(page, page.getByRole('link', { name: 'View my appointments' }));
  await expect(page).toHaveURL(/\/appointments$/);
  await waitForContent(page);

  const cancel = page.getByRole('button', { name: /^Cancel appointment: / });
  await tabToAndPress(page, cancel);
  const confirmation = page.getByRole('dialog', { name: 'Cancel this appointment?' });
  await expect(confirmation.getByRole('button', { name: 'Keep appointment' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(cancel).toBeFocused();
  await page.keyboard.press('Enter');
  await tabToAndPress(page, confirmation.getByRole('button', { name: /^(Yes|Cancel)/ }));
  await expect(page.getByText('Appointment cancelled')).toBeVisible();
  // The card is gone with its buttons; focus stays on the list it was in.
  await expect(page.getByRole('tabpanel', { name: /^Upcoming/ })).toBeFocused();
});

test('a doctor adds and removes time off with the keyboard only', async ({ page }, testInfo) => {
  test.slow();
  // A day per project that no other test uses.
  const today = Temporal.Now.plainDateISO(TIME_ZONE);
  const day = today
    .subtract({ days: today.dayOfWeek - 1 })
    .add({ weeks: 4, days: testInfo.project.name === 'mobile' ? 5 : 4 });
  const daysAhead = today.until(day, { largestUnit: 'days' }).days;
  const reason = `Conference (${testInfo.project.name})`;

  await continueAs(page, 'doctor');
  await page.goto('/doctor/availability');
  await waitForContent(page);

  const from = page.getByRole('button', { name: /^From / });
  await tabToAndPress(page, from);
  const calendar = page.getByRole('dialog', { name: 'From' });
  await expect(calendar.locator('[data-date]:focus')).toHaveCount(1);
  for (let week = 0; week < Math.floor(daysAhead / 7); week += 1) {
    await page.keyboard.press('ArrowDown');
  }
  for (let step = 0; step < daysAhead % 7; step += 1) await page.keyboard.press('ArrowRight');
  await expect(calendar.locator(`[data-date="${day.toString()}"]`)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(calendar).toBeHidden();
  await expect(from).toBeFocused();

  // "To" follows "From", so a single day needs no second choice.
  await tabTo(page, page.getByLabel('Reason (only you see this)'));
  await page.keyboard.type(reason);
  await tabToAndPress(page, page.getByRole('button', { name: 'Add time off' }));
  const item = page.getByRole('listitem').filter({ hasText: reason });
  await expect(item).toContainText('Not saved yet');

  const unsavedBar = page.getByRole('region', { name: 'Unsaved changes' });
  await tabToAndPress(page, unsavedBar.getByRole('button', { name: /^Save/ }));
  await expect(unsavedBar).toBeHidden();
  await expect(page.locator('main:focus')).toHaveCount(1);
  await expect(item).not.toContainText('Not saved yet');

  await tabToAndPress(page, item.getByRole('button', { name: /^Remove time off / }));
  await expect(item).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Time off', exact: true })).toBeFocused();
  await tabToAndPress(page, unsavedBar.getByRole('button', { name: /^Save/ }));
  await expect(unsavedBar).toBeHidden();
});

test('the booking dialog opens again after it was closed', async ({ page }) => {
  await continueAs(page, 'patient');
  await chooseTime(page, 'julia-brenner', 4);
  const dialog = page.getByRole('dialog', { name: 'Confirm your appointment' });
  await tabTo(page, continueLink(page));
  for (let round = 0; round < 3; round += 1) {
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(continueLink(page)).toBeFocused();
  }
});

test('focus stays on the page when the control in use goes away', async ({ page, isMobile }) => {
  await page.goto('/doctors');
  await waitForContent(page);
  await tabToAndPress(page, page.getByRole('button', { name: 'Dismiss demo notice' }));
  await expect(page.getByRole('complementary', { name: 'Demo notice' })).toBeHidden();
  await expect(page.locator('main:focus')).toHaveCount(1);

  // The last "Load more" removes the link itself.
  await page.goto('/doctors?page=2');
  await waitForContent(page);
  await tabToAndPress(page, page.getByRole('link', { name: 'Load more doctors' }));
  await expect(page.locator(':focus')).toHaveText('Showing 36 of 36 doctors');

  await page.goto('/doctors?query=nobody-with-this-name');
  await waitForContent(page);
  await tabToAndPress(page, page.getByRole('link', { name: /^Clear / }).first());
  await expect(page).toHaveURL(/\/doctors$/);
  await expect(page.locator('main:focus')).toHaveCount(1);

  if (isMobile) return; // On phones, Reset is inside the filters sheet.
  await page.goto('/doctors?city=Munich');
  await waitForContent(page);
  const reset = page.getByRole('button', { name: 'Reset' });
  await tabToAndPress(page, reset);
  await expect(page).toHaveURL(/\/doctors$/);
  await expect(reset).toBeFocused();
});

test.describe('on phones', () => {
  test.skip(({ isMobile }) => !isMobile, 'The tab bar and the sideways chip row are for phones');

  test('the tab bar never covers the focused control', async ({ page }) => {
    await continueAs(page, 'patient');
    await page.goto('/demo/outbox');
    await waitForContent(page);
    const lastLink = page.getByRole('contentinfo').getByRole('link').last();
    for (let presses = 0; presses < 60; presses += 1) {
      await page.keyboard.press('Tab');
      await expect.poll(() => isFocusedControlVisible(page)).toBe('visible');
      if (await lastLink.evaluate((element) => element === document.activeElement)) return;
    }
    throw new Error('Never reached the last footer link');
  });

  test('the unsaved-changes bar never covers the focused control', async ({ page }) => {
    await continueAs(page, 'doctor');
    await page.goto('/doctor/availability');
    await waitForContent(page);
    await tabTo(page, page.getByRole('combobox', { name: 'Slot length' }));
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('region', { name: 'Unsaved changes' })).toBeVisible();
    const lastLink = page.getByRole('contentinfo').getByRole('link').last();
    for (let presses = 0; presses < 60; presses += 1) {
      await page.keyboard.press('Tab');
      await expect.poll(() => isFocusedControlVisible(page)).toBe('visible');
      if (await lastLink.evaluate((element) => element === document.activeElement)) return;
    }
    throw new Error('Never reached the last footer link');
  });

  test('focused specialties scroll fully into view', async ({ page }) => {
    await page.goto('/doctors');
    await waitForContent(page);
    const chips = page.getByRole('navigation', { name: 'Specialties' }).getByRole('link');
    await tabTo(page, chips.first());
    const count = await chips.count();
    for (let index = 1; index < count; index += 1) {
      await page.keyboard.press('Tab');
      await expect(chips.nth(index)).toBeFocused();
      await expect(chips.nth(index)).toBeInViewport({ ratio: 1 });
    }
  });
});
