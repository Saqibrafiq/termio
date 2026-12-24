import {
  expect,
  test,
  type Browser,
  type Page,
  type TestInfo,
  newVisitorContext,
} from './fixtures';
import postgres from 'postgres';
import { Temporal } from 'temporal-polyfill';
import { e2eDatabaseUrl } from '../playwright.config';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

/**
 * The doctor portal: Today, the week, and cancelling an appointment with a reason. The
 * appointment to cancel is written straight to the database nine or ten weeks ahead, past the
 * booking horizon, so no other spec books that time.
 */

const TIME_ZONE = 'Europe/Berlin';

function getTestWeek(testInfo: TestInfo): string {
  const offset = 9 + (testInfo.project.name === 'mobile' ? 1 : 0);
  const today = Temporal.Now.plainDateISO(TIME_ZONE);
  return today
    .subtract({ days: today.dayOfWeek - 1 })
    .add({ weeks: offset })
    .toString();
}

async function continueAs(page: Page, role: 'patient' | 'doctor') {
  await page.goto('/login');
  await page.getByRole('button', { name: `Continue as ${role}` }).click();
  await expect(page).toHaveURL(role === 'doctor' ? /\/doctor$/ : /\/doctors$/, {
    timeout: 15_000,
  });
}

/** A new demo patient with an appointment at Dr. Hoffmann's on Monday 09:00 of a test week. */
async function addPatientAppointment(browser: Browser, week: string) {
  const context = await newVisitorContext(browser);
  const page = await context.newPage();
  await continueAs(page, 'patient');
  const session = await (await page.request.get('/api/auth/get-session')).json();
  const patient: { id: string; name: string } = session.user;
  const start = Temporal.PlainDate.from(week)
    .toZonedDateTime({ timeZone: TIME_ZONE, plainTime: '09:00' })
    .toInstant();
  const period = `[${start.toString()},${start.add({ minutes: 20 }).toString()})`;
  const sql = postgres(e2eDatabaseUrl, { max: 1, onnotice: () => {} });
  try {
    await sql`
      insert into appointments (doctor_id, patient_id, period, reason)
      select id, ${patient.id}, ${period}::tstzrange, 'Check-up'
      from doctors where slug = 'lena-hoffmann'`;
  } finally {
    await sql.end();
  }
  return { page, patient, close: () => context.close() };
}

test('Today shows the day with progress, timeline and day navigation', async ({
  page,
  isMobile,
}) => {
  await continueAs(page, 'doctor');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Good \w+, Dr\. Hoffmann/);
  await expect(page.getByRole('heading', { name: 'Today’s schedule' })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  // As in the phone design, the day arrows are on larger screens only.
  if (isMobile) return;
  await page.getByRole('link', { name: 'Next day' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/doctor\?date=\d{4}-\d{2}-\d{2}$/);
  await expect(page.getByRole('heading', { name: 'Schedule', exact: true })).toBeVisible();
});

test('the week view moves between weeks', async ({ page }) => {
  await continueAs(page, 'doctor');
  await page.goto('/doctor/week');
  const title = page.getByRole('heading', { level: 1 });
  const thisWeek = await title.textContent();
  await expectNoSeriousAccessibilityViolations(page);

  await page.getByRole('link', { name: 'Next week' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/doctor\/week\?week=\d{4}-\d{2}-\d{2}$/);
  await expect(title).not.toHaveText(thisWeek ?? '');
});

test('a doctor cancels an appointment with a reason and the patient is emailed', async ({
  page,
  browser,
}, testInfo) => {
  const week = getTestWeek(testInfo);
  const patient = await addPatientAppointment(browser, week);

  await continueAs(page, 'doctor');
  await page.goto(`/doctor/week?week=${week}`);
  // The week grid shows short names ("J. Weber"), the agenda full ones: match the surname.
  const surname = patient.patient.name.replace(' (Demo)', '').split(' ').at(-1) ?? '';
  await page
    .getByRole('button', { name: new RegExp(`09:00.* ${surname}\\b`) })
    .filter({ visible: true })
    .click();
  const sheet = page.getByRole('dialog', { name: 'Appointment' });
  await expect(sheet.getByText(patient.patient.name)).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  await sheet
    .getByLabel('Reason', { exact: true })
    .selectOption({ label: 'The practice is closed' });
  await sheet
    .getByLabel('Message to the patient (optional)')
    .fill('Sorry, please pick a new time online.');
  await sheet.getByRole('button', { name: 'Cancel appointment' }).click();
  await expect(page.getByText('Appointment cancelled')).toBeVisible();

  await expect(async () => {
    await patient.page.goto('/demo/outbox');
    await expect(
      patient.page.getByText(/^Cancelled by the practice: Dr\. Lena Hoffmann, /).first(),
    ).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  await patient.close();
});
