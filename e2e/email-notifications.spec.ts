import { expect, test, type Page, type TestInfo } from '@playwright/test';
import postgres from 'postgres';
import { Temporal } from 'temporal-polyfill';
import { e2eCronSecret, e2eDatabaseUrl } from '../playwright.config';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

/**
 * Emails in demo mode: booking and cancelling write emails to the outbox, and the hourly
 * reminder job (secret-protected) sends reminders. Uses Dr. Florian Seidel, whom no other
 * spec books; desktop and mobile use different weeks.
 */

const DOCTOR_SLUG = 'florian-seidel';

function getEmails(page: Page) {
  return page.getByRole('list', { name: 'Emails, newest first' }).getByRole('listitem');
}

function getTestWeek(testInfo: TestInfo): string {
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

async function bookFirstFreeTime(page: Page, week: string) {
  await page.goto(`/doctors/${DOCTOR_SLUG}?week=${week}`);
  await page
    .getByRole('region', { name: 'Book an appointment' })
    .filter({ visible: true })
    .getByRole('radiogroup', { name: /^Times on / })
    .getByRole('radio', { disabled: false })
    .first()
    .click();
  await expect(page).toHaveURL(/slot=/);
  const slot = new URL(page.url()).searchParams.get('slot') ?? '';
  await page.goto(`/book/${DOCTOR_SLUG}?slot=${encodeURIComponent(slot)}`);
  await page.getByRole('checkbox', { name: /cancelled up to 24 hours before/ }).check();
  await page.getByRole('button', { name: 'Book appointment' }).click();
  await expect(page.getByRole('heading', { name: 'You’re booked.' })).toBeVisible({
    timeout: 15_000,
  });
}

/** Emails go out just after the response, so reload until the one we expect is there. */
async function expectEmailInOutbox(page: Page, subject: RegExp) {
  await expect(async () => {
    await page.goto('/demo/outbox');
    await expect(page.getByText(subject).first()).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
}

/**
 * Gives the signed-in patient an appointment 23 hours from now, booked two days ago, with a
 * doctor who is free then: exactly what the reminder job looks for.
 */
async function addAppointmentDueForReminder(page: Page, testInfo: TestInfo) {
  const session = await (await page.request.get('/api/auth/get-session')).json();
  const patientId: string = session.user.id;
  const start = Temporal.Now.instant().add({ hours: 23 }).round({
    smallestUnit: 'minute',
    roundingMode: 'floor',
  });
  const period = `[${start.toString()},${start.add({ minutes: 20 }).toString()})`;
  const bookedAt = Temporal.Now.instant().subtract({ hours: 48 }).toString();
  const sql = postgres(e2eDatabaseUrl, { max: 1, onnotice: () => {} });
  try {
    await sql`
      insert into appointments (doctor_id, patient_id, period, created_at)
      select d.id, ${patientId}, ${period}::tstzrange, ${bookedAt}::timestamptz
      from doctors d
      where not exists (
        select 1 from appointments a
        where a.doctor_id = d.id and a.status = 'booked' and a.period && ${period}::tstzrange
      )
      order by d.slug desc
      offset ${testInfo.project.name === 'mobile' ? 1 : 0}
      limit 1`;
  } finally {
    await sql.end();
  }
}

test('booking and cancelling send emails to the demo outbox', async ({ page }, testInfo) => {
  await continueAsPatient(page);

  await page.goto('/demo/outbox');
  await expect(page.getByRole('heading', { level: 1, name: 'Demo outbox' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No emails yet' })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await bookFirstFreeTime(page, getTestWeek(testInfo));
  await expect(page.getByRole('link', { name: 'demo outbox' })).toBeVisible();
  await expectEmailInOutbox(page, /^Booked: Dr\. Florian Seidel, /);

  const email = getEmails(page).filter({ hasText: /^Booked/ });
  await expect(email.getByText(/^To: .+@/)).toBeVisible();
  const preview = page.locator('iframe[title^="Email: Booked"]:visible').contentFrame();
  await expect(preview.getByRole('heading', { name: 'Your appointment is booked' })).toBeVisible();
  await expect(preview.getByRole('link', { name: 'Add to calendar' })).toHaveAttribute(
    'href',
    /\/appointments\/[0-9a-f-]+\/ics$/,
  );
  await expectNoSeriousAccessibilityViolations(page);

  await page.goto('/appointments');
  const card = page.getByRole('article', { name: /with Dr\. Florian Seidel$/ });
  await card.getByRole('button', { name: /^Cancel appointment: / }).click();
  await page
    .getByRole('dialog', { name: 'Cancel this appointment?' })
    .getByRole('button', { name: 'Cancel appointment' })
    .click();
  await expect(page.getByText('Appointment cancelled')).toBeVisible();

  await expectEmailInOutbox(page, /^Cancelled: Dr\. Florian Seidel, /);
  // Newest first: the cancellation is open, the confirmation below it.
  await expect(getEmails(page)).toHaveCount(2);
});

test('the reminder job needs the cron secret and sends due reminders', async ({
  page,
}, testInfo) => {
  const unauthorized = await page.request.get('/api/cron/reminders');
  expect(unauthorized.status()).toBe(401);
  const wrongSecret = await page.request.get('/api/cron/reminders', {
    headers: { Authorization: 'Bearer not-the-secret' },
  });
  expect(wrongSecret.status()).toBe(401);

  await continueAsPatient(page);
  await addAppointmentDueForReminder(page, testInfo);

  const run = await page.request.get('/api/cron/reminders', {
    headers: { Authorization: `Bearer ${e2eCronSecret}` },
  });
  expect(run.status()).toBe(200);
  // The other project's run may have sent this one already, so only the outbox is checked.
  expect(await run.json()).toMatchObject({ failed: 0 });

  await expectEmailInOutbox(page, /^Reminder: /);
  const preview = page.locator('iframe[title^="Email: Reminder"]:visible').contentFrame();
  await expect(
    preview.getByRole('heading', { name: 'Your appointment is coming up' }),
  ).toBeVisible();
});
