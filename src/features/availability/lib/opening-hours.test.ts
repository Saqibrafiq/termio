import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import type { WeeklyRule } from '@/shared/lib/generate-slots';
import { getRulesInForce, isOpenAt, summarizeOpeningHours } from './opening-hours';

function rule(weekday: number, startLocal: string, endLocal: string, extra = {}): WeeklyRule {
  return { weekday, startLocal, endLocal, validFrom: '2026-01-01', validUntil: null, ...extra };
}

const RULES = [
  rule(1, '14:00:00', '18:00:00'),
  rule(1, '08:00:00', '12:00:00'),
  rule(3, '08:00:00', '12:00:00'),
  rule(5, '08:00:00', '13:00:00'),
];

describe('summarizeOpeningHours', () => {
  it('lists each weekday with sorted ranges and joins closed days that follow each other', () => {
    expect(summarizeOpeningHours(RULES)).toEqual([
      { label: 'Monday', weekdays: [1], ranges: ['08:00–12:00', '14:00–18:00'] },
      { label: 'Tuesday', weekdays: [2], ranges: [] },
      { label: 'Wednesday', weekdays: [3], ranges: ['08:00–12:00'] },
      { label: 'Thursday', weekdays: [4], ranges: [] },
      { label: 'Friday', weekdays: [5], ranges: ['08:00–13:00'] },
      { label: 'Sat – Sun', weekdays: [6, 7], ranges: [] },
    ]);
  });
});

describe('getRulesInForce', () => {
  it('drops rules that have ended or not started yet', () => {
    const rules = [
      rule(1, '08:00', '12:00', { validUntil: '2026-12-31' }),
      rule(2, '08:00', '12:00', { validFrom: '2027-02-01' }),
      rule(3, '08:00', '12:00'),
    ];
    expect(getRulesInForce(rules, Temporal.PlainDate.from('2027-01-12'))).toEqual([rules[2]]);
  });
});

function at(iso: string) {
  return Temporal.ZonedDateTime.from(`${iso}[Europe/Berlin]`);
}

describe('isOpenAt', () => {
  it('is open inside a range and closed at its end, in a gap and on closed days', () => {
    expect(isOpenAt(RULES, at('2027-01-11T08:00'))).toBe(true);
    expect(isOpenAt(RULES, at('2027-01-11T12:00'))).toBe(false);
    expect(isOpenAt(RULES, at('2027-01-11T13:00'))).toBe(false);
    expect(isOpenAt(RULES, at('2027-01-12T09:00'))).toBe(false);
  });
});
