import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { clampDate, getKeyTargetDate, getMonthWeeks, getWeekStart } from './calendar-month';

const day = (iso: string) => Temporal.PlainDate.from(iso);

describe('getMonthWeeks', () => {
  it('starts weeks on Monday and leaves days of other months blank', () => {
    // January 2027 starts on a Friday and ends on a Sunday.
    const weeks = getMonthWeeks(Temporal.PlainYearMonth.from('2027-01'));
    expect(weeks).toHaveLength(5);
    expect(weeks[0]?.map((date) => date?.day ?? null)).toEqual([null, null, null, null, 1, 2, 3]);
    expect(weeks[4]?.map((date) => date?.day ?? null)).toEqual([25, 26, 27, 28, 29, 30, 31]);
  });

  it('pads the last week of a month that ends mid-week', () => {
    // February 2027: Monday 1st to Sunday 28th fits exactly four weeks.
    expect(getMonthWeeks(Temporal.PlainYearMonth.from('2027-02'))).toHaveLength(4);
    // March 2027 ends on a Wednesday.
    const march = getMonthWeeks(Temporal.PlainYearMonth.from('2027-03'));
    expect(march.at(-1)?.map((date) => date?.day ?? null)).toEqual([
      29,
      30,
      31,
      null,
      null,
      null,
      null,
    ]);
  });
});

describe('getKeyTargetDate', () => {
  // Tuesday 12 January 2027.
  const tuesday = day('2027-01-12');

  it('moves by a day or a week with the arrow keys, across month ends', () => {
    expect(getKeyTargetDate(tuesday, 'ArrowLeft').toString()).toBe('2027-01-11');
    expect(getKeyTargetDate(tuesday, 'ArrowRight').toString()).toBe('2027-01-13');
    expect(getKeyTargetDate(tuesday, 'ArrowUp').toString()).toBe('2027-01-05');
    expect(getKeyTargetDate(day('2027-01-28'), 'ArrowDown').toString()).toBe('2027-02-04');
  });

  it('jumps to the start or end of the week with Home and End', () => {
    expect(getKeyTargetDate(tuesday, 'Home').toString()).toBe('2027-01-11');
    expect(getKeyTargetDate(tuesday, 'End').toString()).toBe('2027-01-17');
  });

  it('moves by a month, or a year with Shift, keeping the day where it exists', () => {
    expect(getKeyTargetDate(tuesday, 'PageDown').toString()).toBe('2027-02-12');
    expect(getKeyTargetDate(day('2027-01-31'), 'PageDown').toString()).toBe('2027-02-28');
    expect(getKeyTargetDate(tuesday, 'PageUp', { isShiftPressed: true }).toString()).toBe(
      '2026-01-12',
    );
  });
});

describe('clampDate', () => {
  it('keeps a date inside the range', () => {
    const min = day('2027-01-10');
    const max = day('2027-01-20');
    expect(clampDate(day('2027-01-05'), min, max)).toEqual(min);
    expect(clampDate(day('2027-01-25'), min, max)).toEqual(max);
    expect(clampDate(day('2027-01-12'), min, max).toString()).toBe('2027-01-12');
  });
});

describe('getWeekStart', () => {
  it('returns the Monday of the week', () => {
    expect(getWeekStart(day('2027-01-14')).toString()).toBe('2027-01-11');
    expect(getWeekStart(day('2027-01-11')).toString()).toBe('2027-01-11');
    expect(getWeekStart(day('2027-01-17')).toString()).toBe('2027-01-11');
  });
});
