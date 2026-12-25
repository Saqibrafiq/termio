import { expect, test, type Page } from './fixtures';
import { expectNoSeriousAccessibilityViolations } from './accessibility';

async function continueAs(page: Page, role: 'patient' | 'doctor') {
  await page.goto('/login');
  await page.getByRole('button', { name: `Continue as ${role}` }).click();
}

/** The account control in the header: a menu on desktop, an avatar that opens a sheet on phones. */
function accountButton(page: Page, name: RegExp | string) {
  const label = typeof name === 'string' ? `Account: ${name}` : name;
  return page.getByRole('button', { name: label }).filter({ visible: true });
}

async function signOut(page: Page, isMobile: boolean) {
  await accountButton(page, /^Account: /).click();
  if (isMobile) await page.getByRole('button', { name: 'Sign out' }).click();
  else await page.getByRole('menuitem', { name: 'Sign out' }).click();
}

test('the login page offers both demo roles without passwords', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to the demo');
  await expect(page.getByRole('button', { name: 'Continue as patient' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue as doctor' })).toBeVisible();
  await expect(page.getByLabel(/password/i)).toHaveCount(0);
  await expectNoSeriousAccessibilityViolations(page);
});

test('continuing as a patient creates a demo patient and opens the doctor search', async ({
  page,
}) => {
  await continueAs(page, 'patient');
  await expect(page).toHaveURL(/\/doctors$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Book a doctor');
  await expect(accountButton(page, /^Account: \S+ \S+ \(Demo\)$/)).toHaveCount(1);
  await expectNoSeriousAccessibilityViolations(page);
});

test('continuing as a doctor opens the schedule of Dr. Lena Hoffmann', async ({ page }) => {
  await continueAs(page, 'doctor');
  await expect(page).toHaveURL(/\/doctor$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Dr. Hoffmann');
  await expect(accountButton(page, 'Dr. Lena Hoffmann')).toHaveCount(1);
  await expectNoSeriousAccessibilityViolations(page);
});

test('a patient who opens the doctor portal is sent back to the search', async ({ page }) => {
  await continueAs(page, 'patient');
  await expect(page).toHaveURL(/\/doctors$/);
  await page.goto('/doctor');
  await expect(page).toHaveURL(/\/doctors$/);
});

test('a signed-out visitor who opens the doctor portal is sent to the login', async ({ page }) => {
  await page.goto('/doctor');
  await expect(page).toHaveURL('/login?returnTo=%2Fdoctor');
});

test('signing out ends the session', async ({ page, isMobile }) => {
  await continueAs(page, 'doctor');
  await expect(page).toHaveURL(/\/doctor$/);
  await signOut(page, isMobile);
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/doctor');
  await expect(page).toHaveURL('/login?returnTo=%2Fdoctor');
});

test('the account menu shows who is signed in', async ({ page, isMobile }) => {
  await continueAs(page, 'doctor');
  await accountButton(page, 'Dr. Lena Hoffmann').click();
  const panel = isMobile ? page.getByRole('dialog', { name: 'Account' }) : page.getByRole('menu');
  await expect(panel).toContainText('Dr. Lena Hoffmann');
  await expect(panel).toContainText('Doctor');
  await expectNoSeriousAccessibilityViolations(page);
});

test('the main navigation marks the current page and follows the role', async ({
  page,
  isMobile,
}) => {
  await page.goto('/doctors');
  const navigation = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true });
  await expect(navigation.getByRole('link', { name: 'Find a doctor' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(
    navigation.getByRole('link', { name: isMobile ? 'Appointments' : 'My appointments' }),
  ).toBeVisible();

  await continueAs(page, 'doctor');
  await expect(navigation.getByRole('link', { name: /^Today/ })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('the project footer is for visitors; signed in, Privacy is in the account menu', async ({
  page,
  isMobile,
}) => {
  const footer = page.getByRole('contentinfo');
  await page.goto('/doctors');
  await expect(footer.getByRole('link', { name: 'Privacy' })).toBeVisible();

  for (const [role, name] of [
    ['patient', /\(Demo\)/],
    ['doctor', 'Dr. Lena Hoffmann'],
  ] as const) {
    await continueAs(page, role);
    await expect(accountButton(page, name)).toBeVisible();
    await expect(footer).toHaveCount(0);
    await accountButton(page, name).click();
    const panel = isMobile ? page.getByRole('dialog', { name: 'Account' }) : page.getByRole('menu');
    await panel.getByRole(isMobile ? 'link' : 'menuitem', { name: 'Privacy' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible();
  }
});
