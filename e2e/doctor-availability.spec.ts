import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

/**
 * The availability editor. Journey 5 adds time off two weeks ahead (a Tuesday on desktop, a
 * Thursday on mobile, so the projects never share a day), checks the public profile, and
 * removes it again. Weekly hours and the slot length are left as they are.
 */

const TIME_ZONE = 'Europe/Berlin';

function getTestDay(testInfo: TestInfo) {
  const today = Temporal.Now.plainDateISO(TIME_ZONE);
  const monday = today.subtract({ days: today.dayOfWeek - 1 }).add({ weeks: 2 });
  const day = monday.add({ days: testInfo.project.name === 'mobile' ? 3 : 1 });
  return { monday: monday.toString(), day: day.toString() };
}

/** "Tuesday 5 January", as the calendar and the day strip name a date. */
function longDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T12:00:00Z`));
}

async function continueAsDoctor(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as doctor' }).click();
  await expect(page).toHaveURL(/\/doctor$/, { timeout: 15_000 });
}

/**
 * Activates a control in the time off card with Enter, as a keyboard user would. In CI's
 * phone project (Linux Chromium), pointer clicks on these controls were reported as landing
 * on their parent element even with nothing on top; that never happened locally or on desktop.
 */
async function pressWithKeyboard(page: Page, control: Locator) {
  await control.focus();
  await page.keyboard.press('Enter');
}

async function pickDate(page: Page, field: 'From' | 'To', isoDate: string) {
  const trigger = page.getByRole('button', { name: new RegExp(`^${field} `) });
  await pressWithKeyboard(page, trigger);
  const popover = page.getByRole('dialog', { name: field });
  const day = popover.getByRole('button', { name: longDate(isoDate), exact: true });
  for (let month = 0; month < 3 && !(await day.isVisible()); month += 1) {
    await popover.getByRole('button', { name: 'Next month' }).click();
  }
  await day.click();
  await expect(popover).toBeHidden();
}

function dayInStrip(page: Page, isoDate: string) {
  return page
    .getByRole('region', { name: 'Book an appointment' })
    .filter({ visible: true })
    .getByRole('radio', { name: new RegExp(`^${longDate(isoDate)}, `) });
}

function saveBar(page: Page) {
  return page.getByRole('region', { name: 'Unsaved changes' });
}

test('journey 5: time off removes the free times from the public profile', async ({
  page,
}, testInfo) => {
  const { monday, day } = getTestDay(testInfo);

  await page.goto(`/doctors/lena-hoffmann?week=${monday}`);
  await expect(dayInStrip(page, day)).toHaveAccessibleName(/, \d+ free times?$/);

  await continueAsDoctor(page);
  await page.goto('/doctor/availability');
  await expect(page.getByRole('heading', { level: 1, name: 'Availability' })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await pickDate(page, 'From', day);
  await pickDate(page, 'To', day);
  await page.getByLabel('Reason (only you see this)').fill('Training day');
  await pressWithKeyboard(page, page.getByRole('button', { name: 'Add time off' }));
  const timeOff = page.getByRole('list', { name: 'Time off' });
  await expect(timeOff.getByText('Not saved yet')).toBeVisible();
  await expect(saveBar(page)).toContainText(/Unsaved changes/);
  await expectNoSeriousAccessibilityViolations(page);

  await saveBar(page).getByRole('button', { name: /^Save/ }).click();
  await expect(page.getByText('Availability saved')).toBeVisible();
  await expect(saveBar(page)).toBeHidden();
  await expect(timeOff.getByText('Training day')).toBeVisible();

  await page.goto(`/doctors/lena-hoffmann?week=${monday}`);
  await expect(dayInStrip(page, day)).toHaveAccessibleName(/, no free times$/);

  // Remove it again, so the profile has its free times back.
  await page.goto('/doctor/availability');
  const item = page.getByRole('listitem').filter({ hasText: 'Training day' });
  await pressWithKeyboard(page, item.getByRole('button', { name: /^Remove time off / }));
  await saveBar(page).getByRole('button', { name: /^Save/ }).click();
  await expect(page.getByText('Availability saved')).toBeVisible();
  await expect(page.getByText('Training day')).toBeHidden();

  await page.goto(`/doctors/lena-hoffmann?week=${monday}`);
  await expect(dayInStrip(page, day)).toHaveAccessibleName(/, \d+ free times?$/);
});

test('hours that end before they start are explained and block saving', async ({
  page,
  isMobile,
}) => {
  await continueAsDoctor(page);
  await page.goto('/doctor/availability');
  if (isMobile) await page.getByRole('button', { name: /^Monday hours/ }).click();

  await page.getByRole('combobox', { name: 'Monday, hours 1: until' }).selectOption('07:00');
  await expect(page.getByText('Monday: the end must be after 08:00.').first()).toBeVisible();
  await saveBar(page).getByRole('button', { name: /^Save/ }).click();

  const summary = page
    .getByRole('alert')
    .filter({ hasText: 'Please fix 1 problem before saving.' });
  await expect(summary).toBeVisible();
  await expect(summary.locator('..')).toBeFocused();
  await expect(
    summary.getByRole('link', { name: 'Monday: the end must be after 08:00.' }),
  ).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  if (isMobile) {
    // Discard sits in the bar on larger screens; on phones, set the time back.
    await page.getByRole('combobox', { name: 'Monday, hours 1: until' }).selectOption('12:00');
  } else {
    await saveBar(page).getByRole('button', { name: 'Discard' }).click();
  }
  await expect(saveBar(page)).toBeHidden();
});
