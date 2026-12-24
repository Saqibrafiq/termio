import {
  expect,
  test,
  type Browser,
  type Download,
  type Page,
  type TestInfo,
  newVisitorContext,
} from './fixtures';
import { Temporal } from 'temporal-polyfill';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

/**
 * Tests run in parallel on desktop and mobile against one database. Each booking test uses
 * its own week from next week on (this week may have no free times left), so no two tests ever compete for the same time (except the race test, on
 * purpose).
 */
function getTestWeek(testInfo: TestInfo, slot: number): string {
  const offset = 1 + slot * 2 + (testInfo.project.name === 'mobile' ? 1 : 0);
  const today = Temporal.Now.plainDateISO('Europe/Berlin');
  return today
    .subtract({ days: today.dayOfWeek - 1 })
    .add({ weeks: offset })
    .toString();
}

async function continueAsPatient(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as patient' }).click();
  // Creating the demo patient can take a moment on a cold server.
  await expect(page).toHaveURL(/\/doctors$/, { timeout: 15_000 });
}

async function newPatientPage(browser: Browser) {
  const context = await newVisitorContext(browser, { reducedMotion: 'reduce' });
  const page = await context.newPage();
  await continueAsPatient(page);
  return page;
}

function bookingCard(page: Page) {
  return page.getByRole('region', { name: 'Book an appointment' }).filter({ visible: true });
}

/** Chooses the first free time of the shown week on a profile and returns its slot. */
async function chooseFirstFreeTime(page: Page): Promise<string> {
  await bookingCard(page)
    .getByRole('radiogroup', { name: /^Times on / })
    .getByRole('radio', { disabled: false })
    .first()
    .click();
  await expect(page).toHaveURL(/slot=/);
  return new URL(page.url()).searchParams.get('slot') ?? '';
}

async function freeSlotInWeek(page: Page, slug: string, week: string): Promise<string> {
  await page.goto(`/doctors/${slug}?week=${week}`);
  return chooseFirstFreeTime(page);
}

async function readDownload(download: Download): Promise<string> {
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}

function booked(page: Page) {
  return page.getByRole('heading', { name: 'You’re booked.' });
}

function pickAnother(page: Page) {
  return page.getByRole('heading', { name: 'Pick another time' });
}

test('journey 1: a patient filters, picks a time and books it in the modal', async ({
  page,
}, testInfo) => {
  await continueAsPatient(page);
  await page.goto('/doctors?specialty=general-practice&language=en');
  const card = page
    .getByRole('region', { name: /doctors?$/ })
    .filter({ visible: true })
    .getByRole('article')
    .first();
  const name = (await card.getByRole('heading', { level: 3 }).textContent()) ?? '';
  await card.getByRole('link', { name, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  const slug = new URL(page.url()).pathname.split('/').at(-1) ?? '';

  // Client-side navigation keeps the profile underneath, so the form opens as a modal.
  await page.goto(`/doctors/${slug}?week=${getTestWeek(testInfo, 0)}`);
  const chosenSlot = await chooseFirstFreeTime(page);
  const times = bookingCard(page).getByRole('radiogroup', { name: /^Times on / });
  const chosenTime =
    (await times.getByRole('radio', { checked: true }).getAttribute('aria-label')) ?? '';
  await bookingCard(page)
    .getByRole('link', { name: /^Continue with / })
    .click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('Confirm your appointment');
  await expect(dialog.getByText(name)).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await dialog
    .getByRole('textbox', { name: 'Reason for visit (optional)' })
    .fill('Annual check-up');
  await dialog.getByRole('checkbox', { name: /cancelled up to 24 hours before/ }).check();
  await dialog.getByRole('button', { name: 'Book appointment' }).click();

  await expect(dialog.getByRole('heading', { name: 'You’re booked.' })).toBeVisible();
  await expect(dialog.getByText(/^Free cancellation until /)).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'View my appointments' })).toBeVisible();

  // Add to calendar downloads a valid iCalendar file for this appointment.
  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('link', { name: 'Add to calendar' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^termio-appointment-\d{4}-\d{2}-\d{2}\.ics$/);
  const calendarFile = await readDownload(download);
  expect(calendarFile).toMatch(/^BEGIN:VCALENDAR\r\n/);
  expect(calendarFile).toContain(`DTSTART:${chosenSlot.replaceAll(/[-:]/g, '')}`);
  expect(calendarFile).toContain('TRIGGER:-PT1H');
  await expectNoSeriousAccessibilityViolations(page);

  // The time is gone from the profile once the modal closes.
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`/doctors/${slug}`));
  await expect(times.getByRole('radio', { name: `${chosenTime}, taken` })).toBeDisabled();
});

test('a failed submit shows an error summary that takes focus', async ({ page }, testInfo) => {
  await continueAsPatient(page);
  const slot = await freeSlotInWeek(page, 'lena-hoffmann', getTestWeek(testInfo, 1));
  await page.goto(`/book/lena-hoffmann?slot=${encodeURIComponent(slot)}`);

  await expect(
    page.getByRole('heading', { level: 1, name: 'Confirm your appointment' }),
  ).toBeVisible();
  await page.getByRole('textbox', { name: 'Reason for visit (optional)' }).fill('x'.repeat(152));
  await page.getByRole('button', { name: 'Book appointment' }).click();

  const summary = page.getByRole('alert').filter({ hasText: 'There are 2 problems' });
  await expect(summary).toBeVisible();
  await expect(summary).toContainText(
    'Shorten the reason for visit to 140 characters, and confirm the cancellation policy.',
  );
  await expect(page.locator(':focus')).toContainText('There are 2 problems');
  await expect(page.getByText('Please shorten this to 140 characters.')).toBeVisible();
  await expect(page.getByText('Please confirm to continue.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Reason for visit (optional)' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await expectNoSeriousAccessibilityViolations(page);
});

test('journey 4: two patients book the same time at once, one gets alternatives', async ({
  browser,
}, testInfo) => {
  const [first, second] = await Promise.all([newPatientPage(browser), newPatientPage(browser)]);
  const slot = await freeSlotInWeek(first, 'lena-hoffmann', getTestWeek(testInfo, 2));
  const href = `/book/lena-hoffmann?slot=${encodeURIComponent(slot)}`;

  for (const page of [first, second]) {
    await page.goto(href);
    await page
      .getByRole('textbox', { name: 'Reason for visit (optional)' })
      .fill('Follow-up appointment');
    await page.getByRole('checkbox', { name: /cancelled up to 24 hours before/ }).check();
  }
  await Promise.all(
    [first, second].map((page) => page.getByRole('button', { name: 'Book appointment' }).click()),
  );

  await expect(async () => {
    const outcomes = await Promise.all(
      [first, second].map(async (page) => ({
        isBooked: await booked(page).isVisible(),
        isTaken: await pickAnother(page).isVisible(),
      })),
    );
    expect(outcomes.filter((outcome) => outcome.isBooked)).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.isTaken)).toHaveLength(1);
  }).toPass({ timeout: 15_000 });

  const loser = (await pickAnother(first).isVisible()) ? first : second;
  await expect(
    loser.getByRole('alert').filter({ hasText: 'That time was just booked by someone else' }),
  ).toBeVisible();
  const alternatives = loser.getByRole('radiogroup', { name: 'Closest free times' });
  await expect(alternatives.getByRole('radio')).toHaveCount(3);
  await expect(alternatives.getByRole('radio').first()).toBeChecked();
  await expectNoSeriousAccessibilityViolations(loser);

  // One click on another time, then book it; the reason and checkbox are kept.
  await alternatives.getByRole('radio').nth(1).click();
  await expect(loser.getByRole('checkbox', { name: /cancelled up to 24 hours/ })).toBeChecked();
  await expect(loser.getByRole('textbox', { name: 'Reason for visit (optional)' })).toHaveValue(
    'Follow-up appointment',
  );
  await loser.getByRole('button', { name: /^Book \w{3} \d{1,2} \w{3}, \d{2}:\d{2}$/ }).click();
  await expect(booked(loser)).toBeVisible();

  await Promise.all([first.context().close(), second.context().close()]);
});

test('a signed-out visitor signs in and comes back to the chosen time', async ({
  page,
}, testInfo) => {
  const slot = await freeSlotInWeek(page, 'lena-hoffmann', getTestWeek(testInfo, 3));
  await bookingCard(page)
    .getByRole('link', { name: /^Continue with / })
    .click();

  await expect(page).toHaveURL(/\/login\?returnTo=/);
  await page.getByRole('button', { name: 'Continue as patient' }).click();

  await expect(page).toHaveURL(`/book/lena-hoffmann?slot=${encodeURIComponent(slot)}`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Confirm your appointment' }),
  ).toBeVisible();
});

test('a doctor is told that only patients can book', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as doctor' }).click();
  await expect(page).toHaveURL(/\/doctor$/);
  await page.goto('/book/lena-hoffmann?slot=2030-01-01T09:00:00Z');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Only patients can book' }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to your schedule' })).toHaveAttribute(
    'href',
    '/doctor',
  );
});
