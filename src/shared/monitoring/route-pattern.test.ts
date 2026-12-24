import { describe, expect, it } from 'vitest';
import { toRoutePattern } from './route-pattern';

describe('toRoutePattern', () => {
  it.each([
    ['/', '/'],
    ['/doctors', '/doctors'],
    ['/doctors/lena-hoffmann', '/doctors/[slug]'],
    ['/book/lena-hoffmann', '/book/[slug]'],
    ['/appointments/3f2a/ics', '/appointments/[id]/ics'],
    ['/doctor/availability', '/doctor/availability'],
  ])('turns %s into %s', (pathname, pattern) => {
    expect(toRoutePattern(pathname)).toBe(pattern);
  });
});
