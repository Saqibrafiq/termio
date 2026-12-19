import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { getCalendarWeek, getSearchWindow } from './search-window';

const timeZone = 'Europe/Berlin';
// Wednesday 13 January 2027, 09:30 in Berlin.
const now = Temporal.Instant.from('2027-01-13T08:30:00Z');

function describeWindow(window: ReturnType<typeof getSearchWindow>) {
  if (!window) return null;
  return {
    from: window.from.toZonedDateTimeISO(timeZone).toPlainDateTime().toString(),
    to: window.to.toZonedDateTimeISO(timeZone).toPlainDateTime().toString(),
  };
}

describe('getSearchWindow', () => {
  it('has no window without a date or the this-week toggle', () => {
    expect(getSearchWindow({ date: null, thisWeek: false, now, timeZone })).toBeNull();
  });

  it('runs "this week" from now to the end of Sunday', () => {
    expect(describeWindow(getSearchWindow({ date: null, thisWeek: true, now, timeZone }))).toEqual({
      from: '2027-01-13T09:30:00',
      to: '2027-01-18T00:00:00',
    });
  });

  it('on a Sunday, "this week" ends at midnight the same day', () => {
    const sunday = Temporal.Instant.from('2027-01-17T10:00:00Z');
    expect(
      describeWindow(getSearchWindow({ date: null, thisWeek: true, now: sunday, timeZone })),
    ).toEqual({ from: '2027-01-17T11:00:00', to: '2027-01-18T00:00:00' });
  });

  it('covers the whole chosen day in the practice time zone', () => {
    expect(
      describeWindow(getSearchWindow({ date: '2027-01-20', thisWeek: false, now, timeZone })),
    ).toEqual({ from: '2027-01-20T00:00:00', to: '2027-01-21T00:00:00' });
  });

  it('covers a 23-hour day when the clocks spring forward', () => {
    const window = getSearchWindow({ date: '2027-03-28', thisWeek: false, now, timeZone });
    expect(window?.from.until(window.to).total('hours')).toBe(23);
  });

  it('uses the overlap when both a date and "this week" are set', () => {
    expect(
      describeWindow(getSearchWindow({ date: '2027-01-15', thisWeek: true, now, timeZone })),
    ).toEqual({ from: '2027-01-15T00:00:00', to: '2027-01-16T00:00:00' });
  });

  it('is empty when the date is outside this week', () => {
    const window = getSearchWindow({ date: '2027-01-25', thisWeek: true, now, timeZone });
    expect(window && Temporal.Instant.compare(window.from, window.to)).toBeGreaterThanOrEqual(0);
  });

  it('ignores an impossible date', () => {
    expect(getSearchWindow({ date: '2027-02-30', thisWeek: false, now, timeZone })).toBeNull();
  });
});

describe('getCalendarWeek', () => {
  it('runs next week from Monday midnight to the following Monday', () => {
    expect(describeWindow(getCalendarWeek({ now, timeZone, weeksAhead: 1 }))).toEqual({
      from: '2027-01-18T00:00:00',
      to: '2027-01-25T00:00:00',
    });
  });

  it('starts this week now', () => {
    expect(describeWindow(getCalendarWeek({ now, timeZone }))).toEqual({
      from: '2027-01-13T09:30:00',
      to: '2027-01-18T00:00:00',
    });
  });
});
