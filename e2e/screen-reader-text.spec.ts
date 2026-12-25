import { expect, test, type Page } from './fixtures';

/** One space at most, and none before a comma, where Chrome adds one: "Check-up , done". */
function collapseSpaces(text: string): string {
  return text.replace(/\s+/g, ' ').replaceAll(' ,', ',').trim();
}

/**
 * NVDA reads a link or button from its pieces of text, not from the name the browser computes.
 * The browser adds a space between pieces that only the layout separates; NVDA doesn't, and
 * says "Changetime". So the pieces, joined as they are, must match the computed name.
 */
async function findRunTogetherText(page: Page): Promise<string[]> {
  const session = await page.context().newCDPSession(page);
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  await session.detach();
  const nodesById = new Map(nodes.map((node) => [node.nodeId, node]));
  function getText(node: (typeof nodes)[number]): string {
    if (node.role?.value === 'StaticText') return String(node.name?.value ?? '');
    return (node.childIds ?? [])
      .map((id) => nodesById.get(id))
      .map((child) => (child ? getText(child) : ''))
      .join('');
  }
  const problems: string[] = [];
  for (const node of nodes) {
    if (!['link', 'button'].includes(String(node.role?.value))) continue;
    const name = collapseSpaces(String(node.name?.value ?? ''));
    const text = collapseSpaces(getText(node));
    // Only a difference in spaces: an aria-label may say something else on purpose.
    if (text !== name && text.replaceAll(' ', '') === name.replaceAll(' ', '')) {
      problems.push(`"${text}" instead of "${name}"`);
    }
  }
  return problems;
}

async function expectSeparateWords(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await expect(page.locator('[data-slot="skeleton"]:visible')).toHaveCount(0);
  expect(await findRunTogetherText(page), path).toEqual([]);
}

async function continueAs(page: Page, role: 'patient' | 'doctor') {
  await page.goto('/login');
  await page.getByRole('button', { name: `Continue as ${role}` }).click();
  await expect(page).toHaveURL(role === 'doctor' ? /\/doctor$/ : /\/doctors$/);
}

test('links and buttons have spaces between their words for a visitor', async ({ page }) => {
  for (const path of ['/', '/login', '/doctors', '/doctors/julia-brenner', '/privacy']) {
    await expectSeparateWords(page, path);
  }
});

test('links and buttons have spaces between their words for a patient', async ({ page }) => {
  await continueAs(page, 'patient');
  await page.goto('/doctors/julia-brenner');
  const card = page.getByRole('region', { name: 'Book an appointment' }).filter({ visible: true });
  await card.getByRole('radio', { name: / to / }).first().click();
  await page
    .getByRole('link', { name: /^Continue with / })
    .filter({ visible: true })
    .click();
  await expect(page.getByRole('dialog', { name: 'Confirm your appointment' })).toBeVisible();
  expect(await findRunTogetherText(page)).toEqual([]);
  await expectSeparateWords(page, '/appointments');
  await expectSeparateWords(page, '/demo/outbox');
});

test('links and buttons have spaces between their words for a doctor', async ({ page }) => {
  await continueAs(page, 'doctor');
  for (const path of ['/doctor', '/doctor/week', '/doctor/availability']) {
    await expectSeparateWords(page, path);
  }
});
