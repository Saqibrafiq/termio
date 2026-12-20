import { expect, test, type Page, type Route, type TestInfo } from '@playwright/test';
import postgres from 'postgres';
import { Temporal } from 'temporal-polyfill';
import { e2eDatabaseUrl } from '../playwright.config';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

/**
 * Journey 3: a patient cancels an appointment, and cancelling within 24 hours is blocked.
 * The booking tests use Dr. Lena Hoffmann and the search results; these use other doctors,
 * and desktop and mobile use different weeks, so parallel runs never compete for a time.
 */

function getTestWeek(testInfo: TestInfo): string {
  // From the week after next, so the time is always more than 24 hours away.
  const offset = 2 + (testInfo.project.name === 'mobile' ? 1 : 0);
  const today = Temporal.Now.plainDateISO('Europe/Berlin');
  return today
    .subtract({ days: today.dayOfWeek - 1 })
    .add({ weeks: offset })
    .toString();
}

/** Fails Server Action calls (POST) to the page, as if the connection dropped. */
function failAction(route: Route) {
  return route.request().method() === 'POST' ? route.abort() : route.fallback();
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

/**
 * Gives the signed-in patient an appointment starting in three hours, with a doctor who is
 * free then. Booking it through the app isn't possible: there may be no bookable time that
 * soon (the app needs two hours' notice and doctors keep office hours).
 */
async function addAppointmentSoon(page: Page, testInfo: TestInfo) {
  const session = await (await page.request.get('/api/auth/get-session')).json();
  const patientId: string = session.user.id;
  const start = Temporal.Now.instant().add({ hours: 3 }).round({
    smallestUnit: 'minute',
    roundingMode: 'floor',
  });
  const period = `[${start.toString()},${start.add({ minutes: 20 }).toString()})`;
  const sql = postgres(e2eDatabaseUrl, { max: 1, onnotice: () => {} });
  try {
    await sql`
      insert into appointments (doctor_id, patient_id, period)
      select d.id, ${patientId}, ${period}::tstzrange
      from doctors d
      where d.slug not in ('lena-hoffmann', 'paul-neumann')
        and not exists (
          select 1 from appointments a
          where a.doctor_id = d.id and a.status = 'booked' and a.period && ${period}::tstzrange
        )
      order by d.slug
      offset ${testInfo.project.name === 'mobile' ? 1 : 0}
      limit 1`;
  } finally {
    await sql.end();
  }
}

test('journey 3: a patient cancels an appointment from the list', async ({ page }, testInfo) => {
  await continueAsPatient(page);
  await bookFirstFreeTime(page, 'paul-neumann', getTestWeek(testInfo));

  await page.getByRole('link', { name: 'View my appointments' }).click();
  await expect(page).toHaveURL(/\/appointments$/);
  await expect(page.getByRole('heading', { level: 1, name: 'My appointments' })).toBeVisible();
  await expect(page.getByText(/^1 upcoming · your next visit is/)).toBeVisible();
  const card = page.getByRole('article', { name: /with Dr\. Paul Neumann$/ });
  await expect(card).toBeVisible();
  await expect(card.getByText('Confirmed')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await card.getByRole('button', { name: /^Cancel appointment: / }).click();
  const dialog = page.getByRole('dialog', { name: 'Cancel this appointment?' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Dr. Paul Neumann · Ophthalmology')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  // Keeping it changes nothing.
  await dialog.getByRole('button', { name: 'Keep appointment' }).click();
  await expect(dialog).toBeHidden();
  await expect(card).toBeVisible();

  // A failed request puts the card back with an error toast.
  await page.route('**/appointments', failAction);
  await card.getByRole('button', { name: /^Cancel appointment: / }).click();
  await dialog.getByRole('button', { name: 'Cancel appointment' }).click();
  await expect(
    page.getByText('We could not cancel this appointment.', { exact: false }),
  ).toBeVisible();
  await expect(card).toBeVisible();
  await page.unroute('**/appointments', failAction);

  await card.getByRole('button', { name: /^Cancel appointment: / }).click();
  await dialog.getByRole('button', { name: 'Cancel appointment' }).click();
  await expect(card).toBeHidden();
  await expect(page.getByText('Appointment cancelled')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No upcoming appointments' })).toBeVisible();

  await page.getByRole('tab', { name: /^Cancelled/ }).click();
  await expect(page).toHaveURL(/\?tab=cancelled$/);
  const cancelledCard = page.getByRole('article', { name: /with Dr\. Paul Neumann$/ });
  await expect(cancelledCard.getByText('Cancelled', { exact: true })).toBeVisible();
  await expect(cancelledCard.getByRole('link', { name: /^Find a new time/ })).toBeVisible();

  // The tab is kept in the URL, so a reload shows the same list.
  await page.reload();
  await expect(page.getByRole('tab', { name: /^Cancelled/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('journey 3: cancelling within 24 hours is blocked with the practice’s number', async ({
  page,
}, testInfo) => {
  await continueAsPatient(page);
  await addAppointmentSoon(page, testInfo);

  await page.goto('/appointments');
  const card = page.getByRole('article').first();
  await expect(card.getByText('Less than 24 hours left. Please call the practice')).toBeVisible();
  await expect(card.getByRole('link', { name: /^0\d/ })).toHaveAttribute('href', /^tel:0\d+$/);
  await expect(card.getByRole('button', { name: /^Cancel appointment: / })).toBeDisabled();
  await expectNoSeriousAccessibilityViolations(page);
});
