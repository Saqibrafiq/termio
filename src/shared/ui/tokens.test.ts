import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { wcagContrast } from 'culori';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('../../app/globals.css', import.meta.url)), 'utf8');

function readTheme(selector: ':root' | '.dark'): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf('}', start));
  const tokens: Record<string, string> = {};
  for (const [, name, value] of block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
    if (name && value) tokens[name] = value.trim();
  }
  return tokens;
}

// Text/background pairs used by the components. WCAG 2.2 AA: 4.5:1 for normal text.
const TEXT_PAIRS: Array<[foreground: string, background: string]> = [
  ['fg', 'surface'],
  ['fg', 'surface-raised'],
  ['fg', 'surface-2'],
  ['muted-fg', 'surface'],
  ['muted-fg', 'surface-raised'],
  ['muted-fg', 'surface-2'],
  ['brand-700', 'surface'],
  ['brand-700', 'surface-raised'],
  ['brand-700', 'brand-50'],
  ['brand-700', 'brand-100'],
  ['on-brand', 'brand-600'],
  ['on-brand', 'brand-700'],
  ['on-accent', 'accent-400'],
  ['accent-700', 'accent-50'],
  ['accent-700', 'surface-raised'],
  ['danger-700', 'danger-50'],
  ['danger-700', 'surface-raised'],
  ['on-danger', 'danger'],
  ['on-hero', 'hero-from'],
  ['on-hero', 'hero-to'],
];

// Non-text UI (borders of inputs, focus rings): WCAG 1.4.11 needs 3:1.
const UI_PAIRS: Array<[foreground: string, background: string]> = [
  ['brand-600', 'surface'],
  ['brand-600', 'surface-raised'],
  ['danger', 'surface-raised'],
  // Large display numbers on the login hero (36px and up), where 3:1 is enough (WCAG 1.4.3).
  ['accent-400', 'hero-from'],
];

describe.each([':root', '.dark'] as const)('colour tokens in %s', (selector) => {
  const tokens = readTheme(selector);

  it.each(TEXT_PAIRS)('%s on %s has at least 4.5:1 contrast', (foreground, background) => {
    const ratio = wcagContrast(tokens[foreground] ?? '', tokens[background] ?? '');
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it.each(UI_PAIRS)('%s on %s has at least 3:1 contrast', (foreground, background) => {
    const ratio = wcagContrast(tokens[foreground] ?? '', tokens[background] ?? '');
    expect(ratio).toBeGreaterThanOrEqual(3);
  });
});
