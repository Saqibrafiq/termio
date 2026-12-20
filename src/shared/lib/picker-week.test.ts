import { describe, expect, it } from 'vitest';
import { getInitialDay, getSlotDate, resolvePickerWeek } from './picker-week';

const NO_PARAMS = { week: null, date: null, slot: null };
const RANGE = { timeZone: 'Europe/Berlin', today: '2027-01-12', lastDay: '2027-03-13' };

describe('resolvePickerWeek', () => {
  it('opens on the week of the next free day when the URL names nothing', () => {
    expect(resolvePickerWeek({ ...RANGE, params: NO_PARAMS, nextFreeDate: '2027-01-21' })).toEqual({
      weekStart: '2027-01-18',
      canGoBack: true,
      canGoForward: true,
    });
  });

  it('prefers the URL: week, then the chosen time, then the chosen day', () => {
    const base = { ...RANGE, nextFreeDate: '2027-01-12' };
    expect(
      resolvePickerWeek({
        ...base,
        params: { ...NO_PARAMS, week: '2027-02-01', date: '2027-01-20' },
      }).weekStart,
    ).toBe('2027-02-01');
    // 23:30 UTC on Sunday 24 January is Monday 25 January in Berlin.
    expect(
      resolvePickerWeek({ ...base, params: { ...NO_PARAMS, slot: '2027-01-24T23:30:00Z' } })
        .weekStart,
    ).toBe('2027-01-25');
    expect(
      resolvePickerWeek({ ...base, params: { ...NO_PARAMS, date: '2027-01-27' } }).weekStart,
    ).toBe('2027-01-25');
  });

  it('keeps the week between this week and the booking horizon', () => {
    const past = resolvePickerWeek({
      ...RANGE,
      params: { ...NO_PARAMS, week: '2026-12-01' },
      nextFreeDate: null,
    });
    expect(past).toEqual({ weekStart: '2027-01-11', canGoBack: false, canGoForward: true });
    const far = resolvePickerWeek({
      ...RANGE,
      params: { ...NO_PARAMS, week: '2027-06-01' },
      nextFreeDate: null,
    });
    expect(far).toEqual({ weekStart: '2027-03-08', canGoBack: true, canGoForward: false });
  });
});

describe('getSlotDate', () => {
  it('reads the local date of a slot, and ignores nonsense', () => {
    expect(getSlotDate('2027-01-12T09:20:00Z', 'Europe/Berlin')).toBe('2027-01-12');
    expect(getSlotDate('2027-13-45T99:00:00Z', 'Europe/Berlin')).toBeNull();
    expect(getSlotDate(null, 'Europe/Berlin')).toBeNull();
  });
});

describe('getInitialDay', () => {
  const days = [
    { date: '2027-01-11', slots: [{ start: 'a', end: 'b', isTaken: true }] },
    { date: '2027-01-12', slots: [{ start: 'c', end: 'd', isTaken: false }] },
    { date: '2027-01-13', slots: [{ start: 'e', end: 'f', isTaken: false }] },
  ];

  it('uses the first preferred day that has free times, else the first free day', () => {
    expect(getInitialDay(days, ['2027-01-13'])).toBe('2027-01-13');
    expect(getInitialDay(days, ['2027-01-11', null])).toBe('2027-01-12');
    expect(getInitialDay([], [null])).toBeNull();
  });
});
