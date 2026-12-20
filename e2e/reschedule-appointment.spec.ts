import { expect, test, type Page, type TestInfo } from '@playwright/test';
import postgres from 'postgres';
import { Temporal } from 'temporal-polyfill';
import { e2eDatabaseUrl } from '../playwright.config';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

/**
 * Journey 2: a patient moves an appointment to another day. These tests use their own
 * doctors, and desktop and mobile use different weeks, so parallel runs never compete.
 */

function getWeek(testInfo: TestInfo): string {
  // From the week after next, so the booked time is always more than 24 hours away.
  const offset = 2 + (testInfo.project.name === 'mobile' ? 1 : 0);
  const today = Temporal.Now.plainDateISO('Europe/Berlin');
  return today
    .subtract({ days: today.dayOfWeek - 1 })
    .add({ weeks: offset })
    .toString();
}

async function continueAsPatient(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as patient' }).click();
  await expect(page).toHaveURL(/\/doctors$/, { timeout: 15_000 });
}

async function bookFirstFreeTime(page: Page, slug: string, week: string) {
  await page.goto(`/doctors/${slug}?week=${week}`);
  await page
    .getByRole('region', { name: 'Book an appointment' })
    .filter({ visible: true })
    .getByRole('radiogroup', { name: /^Times on / })
    .getByRole('radio', { disabled: false })
    .first()
    .click();
  await expect(page).toHaveURL(/slot=/);
  const slot = new URL(page.url()).searchParams.get('slot') ?? '';
  await page.goto(`/book/${slug}?slot=${encodeURIComponent(slot)}`);
  await page.getByRole('checkbox', { name: /cancelled up to 24 hours before/ }).check();
  await page.getByRole('button', { name: 'Book appointment' }).click();
  await expect(page.getByRole('heading', { name: 'You’re booked.' })).toBeVisible({
    timeout: 15_000,
  });
}

/** Opens the sheet from the list; returns it and the card's name before the move. */
async function openRescheduleSheet(page: Page) {
  await page.goto('/appointments');
  // The list is inert while the sheet is open, so read the card first.
  const before = await page.getByRole('article').first().getAttribute('aria-label');
  await page.getByRole('button', { name: /^Reschedule appointment: / }).click();
  const sheet = page.getByRole('dialog', { name: 'Reschedule' });
  await expect(sheet.getByRole('radiogroup', { name: 'Day', exact: true })).toBeVisible();
  return { sheet, before };
}

/** Chooses the first free time on the first free day of the next week shown in the sheet. */
async function chooseTimeNextWeek(page: Page) {
  const sheet = page.getByRole('dialog', { name: 'Reschedule' });
  await sheet.getByRole('button', { name: 'Next week' }).click();
  await expect(page).toHaveURL(/week=/);
  await expect(sheet.getByRole('radiogroup', { name: 'Day', exact: true })).toBeVisible();
  await sheet
    .getByRole('radiogroup', { name: /^Times on / })
    .getByRole('radio', { disabled: false })
    .first()
    .click();
  await expect(page).toHaveURL(/slot=/);
  return new URL(page.url()).searchParams.get('slot') ?? '';
}

test('journey 2: a patient moves an appointment to another day and can undo it', async ({
  page,
}, testInfo) => {
  await continueAsPatient(page);
  await bookFirstFreeTime(page, 'clara-weiss', getWeek(testInfo));

  const { sheet, before } = await openRescheduleSheet(page);
  await expect(sheet.getByText('Dr. Clara Weiß · Neurology')).toBeVisible();
  await expect(sheet.getByText('Currently')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await chooseTimeNextWeek(page);
  const moveButton = sheet.getByRole('button', { name: /^Move to / });
  const target = (await moveButton.textContent())?.replace('Move to ', '') ?? '';
  await moveButton.click();

  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/\/appointments$/);
  await expect(page.getByText(`Appointment moved to ${target}`)).toBeVisible();
  const card = page.getByRole('article', { name: /with Dr\. Clara Weiß$/ });
  await expect(card).not.toHaveAttribute('aria-label', before ?? '');

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText(/^Moved back to /)).toBeVisible();
  await expect(card).toHaveAttribute('aria-label', before ?? '');
});

test('journey 2: a time taken meanwhile reopens the sheet with the closest free times', async ({
  page,
}, testInfo) => {
  await continueAsPatient(page);
  await bookFirstFreeTime(page, 'sophie-brandt', getWeek(testInfo));
  await openRescheduleSheet(page);
  const slot = await chooseTimeNextWeek(page);

  // Someone else books that time before the patient confirms.
  const sql = postgres(e2eDatabaseUrl, { max: 1, onnotice: () => {} });
  try {
    await sql`
      insert into appointments (doctor_id, patient_id, period)
      select d.id, u.id, tstzrange(${slot}::timestamptz, ${slot}::timestamptz + interval '1 minute')
      from doctors d, "user" u
      where d.slug = 'sophie-brandt' and u.role = 'doctor'
      limit 1`;
  } finally {
    await sql.end();
  }

  const sheet = page.getByRole('dialog', { name: 'Reschedule' });
  await sheet.getByRole('button', { name: /^Move to / }).click();
  await expect(sheet.getByText('That time was just booked by someone else.')).toBeVisible();
  await expect(
    sheet.getByRole('button', { name: /^\w{3} \d+ \w{3}, \d\d:\d\d$/ }).first(),
  ).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
});
