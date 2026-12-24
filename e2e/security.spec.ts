import { createVisitorAddress, expect, test } from './fixtures';

/** Security headers on every response, and the demo login rate limit (ADR 0009). */

const EXPECTED_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'cross-origin-opener-policy': 'same-origin',
};

for (const path of ['/', '/doctors/lena-hoffmann', '/login']) {
  test(`${path} is served with the security headers`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    const headers = response.headers();
    expect(headers).toMatchObject(EXPECTED_HEADERS);
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['content-security-policy']).not.toContain("'unsafe-eval'");
    expect(headers['permissions-policy']).toContain('camera=()');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-powered-by']).toBeUndefined();
  });
}

test('without a Sentry address, an error in the browser is not sent anywhere', async ({
  page,
  baseURL,
}) => {
  const thirdPartyRequests: string[] = [];
  page.on('request', (request) => {
    const { protocol, origin } = new URL(request.url());
    if (protocol.startsWith('http') && origin !== new URL(baseURL!).origin) {
      thirdPartyRequests.push(request.url());
    }
  });
  await page.goto('/doctors/lena-hoffmann');

  const reported = page.waitForEvent('pageerror');
  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error('Thrown by the test');
    }, 0);
  });
  await reported;
  await page.waitForLoadState('networkidle');
  await page.goto('/doctors');
  await page.waitForLoadState('networkidle');
  expect(thirdPartyRequests).toEqual([]);
});

test('the demo login refuses an address after ten sign-ins in ten minutes', async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One run is enough; it signs in eleven times.');
  test.setTimeout(90_000);
  // One address for all eleven attempts, new on every run and retry.
  await context.setExtraHTTPHeaders({ 'x-forwarded-for': createVisitorAddress() });

  for (let attempt = 1; attempt <= 10; attempt += 1) {
    await context.clearCookies();
    await page.goto('/login');
    await page.getByRole('button', { name: 'Continue as patient' }).click();
    await expect(page).toHaveURL(/\/doctors$/, { timeout: 15_000 });
  }

  await context.clearCookies();
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as doctor' }).click();
  await expect(
    page.getByRole('alert').filter({
      hasText: /Too many attempts\. Please wait (a minute|\d+ minutes) and try again\./,
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('the demo reset refuses requests without the cron secret', async ({ request }) => {
  // The authorized reset is covered by integration tests; here it would change data that
  // other tests running in parallel rely on.
  expect((await request.get('/api/cron/reset-demo')).status()).toBe(401);
  const wrongSecret = await request.get('/api/cron/reset-demo', {
    headers: { authorization: 'Bearer not-the-secret' },
  });
  expect(wrongSecret.status()).toBe(401);
});
