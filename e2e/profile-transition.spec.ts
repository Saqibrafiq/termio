import { expect, test, type Page } from './fixtures';

/** Every view transition animation the page starts, as "group(doctor-name-lena-hoffmann)". */
async function recordTransitions(page: Page) {
  await page.addInitScript(() => {
    const recorded: string[] = [];
    Object.assign(window, { recordedTransitions: recorded });
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (options) => {
      const transition = start(options);
      transition.ready.then(
        () => {
          for (const animation of document.getAnimations()) {
            const { effect } = animation;
            const target = effect instanceof KeyframeEffect ? effect.pseudoElement : null;
            const match = target?.match(/^::view-transition-(group\(doctor-.+\))$/);
            if (match?.[1]) recorded.push(match[1]);
          }
        },
        () => {},
      );
      return transition;
    };
  });
}

function getRecordedTransitions(page: Page) {
  return page.evaluate(() =>
    [...(window as unknown as { recordedTransitions: string[] }).recordedTransitions].toSorted(),
  );
}

/** Opens the search and waits until the first doctor's profile has been loaded ahead. */
async function openSearch(page: Page) {
  const profileLoaded = page.waitForResponse(
    (response) => /\/doctors\/[a-z-]+\?_rsc=/.test(response.url()) && response.ok(),
  );
  await page.goto('/doctors');
  const nameLink = page.getByRole('article').first().getByRole('heading').getByRole('link');
  await nameLink.scrollIntoViewIfNeeded();
  await profileLoaded;
  await page.waitForLoadState('networkidle');
  const slug = (await nameLink.getAttribute('href'))!.replace('/doctors/', '');
  return { nameLink, slug };
}

test.beforeEach(async ({ page }) => {
  await recordTransitions(page);
});

test.describe('with motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  });

  test('opening a doctor moves their avatar and name into the profile', async ({ page }) => {
    const { nameLink, slug } = await openSearch(page);
    await nameLink.click();
    await expect(page).toHaveURL(new RegExp(`/doctors/${slug}$`));
    await expect
      .poll(() => getRecordedTransitions(page))
      .toEqual([`group(doctor-avatar-${slug})`, `group(doctor-name-${slug})`]);
  });

  test('changing the search does not move any doctor', async ({ page }) => {
    await openSearch(page);
    await page
      .getByRole('link', { name: /Dermatology/ })
      .first()
      .click();
    await expect(page).toHaveURL(/specialty=dermatology/);
    await expect(page.getByRole('article').first()).toContainText('Dermatology');
    expect(await getRecordedTransitions(page)).toEqual([]);
  });
});

test('with reduced motion the profile opens without moving anything', async ({ page }) => {
  const { nameLink, slug } = await openSearch(page);
  await nameLink.click();
  await expect(page).toHaveURL(new RegExp(`/doctors/${slug}$`));
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await getRecordedTransitions(page)).toEqual([]);
});
