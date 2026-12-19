import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DURATION, EASE_IN_OUT, EASE_OUT } from './tokens';

const css = readFileSync(new URL('../../../app/globals.css', import.meta.url), 'utf8');

function readCssVariable(name: string): string {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);
  if (!match?.[1]) throw new Error(`--${name} is not defined in globals.css`);
  return match[1].trim();
}

describe('motion tokens', () => {
  it.each(Object.entries(DURATION))('duration %s matches the CSS variable', (name, seconds) => {
    expect(readCssVariable(`duration-${name}`)).toBe(`${Math.round(seconds * 1000)}ms`);
  });

  it('easing curves match the CSS variables', () => {
    expect(readCssVariable('ease-out')).toBe(`cubic-bezier(${EASE_OUT.join(', ')})`);
    expect(readCssVariable('ease-in-out')).toBe(`cubic-bezier(${EASE_IN_OUT.join(', ')})`);
  });
});
