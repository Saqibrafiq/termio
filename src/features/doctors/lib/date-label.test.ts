import { expect, it } from 'vitest';
import { getDateLabel } from './date-label';

it('names today and tomorrow, and formats other dates', () => {
  const range = { today: '2026-12-19', tomorrow: '2026-12-20', lastDay: '2027-02-17' };
  expect(getDateLabel('2026-12-19', range)).toBe('Today, Sat 19 Dec');
  expect(getDateLabel('2026-12-20', range)).toBe('Tomorrow, Sun 20 Dec');
  expect(getDateLabel('2027-01-12', range)).toBe('Tue 12 Jan');
});
