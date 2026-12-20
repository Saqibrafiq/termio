import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { formatHex } from 'culori';
import { describe, expect, it } from 'vitest';
import { EMAIL_COLORS } from './email-colors';

const css = readFileSync(fileURLToPath(new URL('../../app/globals.css', import.meta.url)), 'utf8');

function readLightTokens(): Record<string, string> {
  const start = css.indexOf(':root {');
  const block = css.slice(start, css.indexOf('}', start));
  const tokens: Record<string, string> = {};
  for (const [, name, value] of block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
    if (name && value) tokens[name] = value.trim();
  }
  return tokens;
}

describe('EMAIL_COLORS', () => {
  const tokens = readLightTokens();

  it.each(Object.entries(EMAIL_COLORS))('matches the light %s token', (name, hex) => {
    const token = tokens[name];
    expect(token, `--${name} is missing from :root`).toBeDefined();
    expect(formatHex(token)).toBe(hex);
  });
});
