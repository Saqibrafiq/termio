import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { getWeekRange, groupWeekSlots } from './week-slots';

const instant = (iso: string) => Temporal.Instant.from(iso);
const slot = (start: string, end: string) => ({ start: instant(start), end: instant(end) });

describe('getWeekRange', () => {
  it('spans local midnight to midnight, also across a daylight-saving change', () => {
    // Clocks go forward on Sunday 28 March 2027 in Berlin.
    const { from, to } = getWeekRange(Temporal.PlainDate.from('2027-03-22'), 'Europe/Berlin');
    expect(from.toString()).toBe('2027-03-21T23:00:00Z');
    expect(to.toString()).toBe('2027-03-28T22:00:00Z');
  });
});

describe('groupWeekSlots', () => {
  it('puts each slot on its local day and marks booked ones as taken', () => {
    const candidates = [
      slot('2027-01-12T09:00:00Z', '2027-01-12T09:20:00Z'),
      slot('2027-01-12T09:20:00Z', '2027-01-12T09:40:00Z'),
      // 23:30 UTC on Thursday is already Friday in Berlin.
      slot('2027-01-14T23:30:00Z', '2027-01-14T23:50:00Z'),
    ];
    const free = [candidates[0], candidates[2]].filter((value) => value !== undefined);
    const days = groupWeekSlots({
      weekStart: Temporal.PlainDate.from('2027-01-11'),
      timeZone: 'Europe/Berlin',
      candidates,
      free,
    });
    expect(days.map((day) => day.date)).toEqual([
      '2027-01-11',
      '2027-01-12',
      '2027-01-13',
      '2027-01-14',
      '2027-01-15',
      '2027-01-16',
      '2027-01-17',
    ]);
    expect(days[1]?.slots).toEqual([
      { start: '2027-01-12T09:00:00Z', end: '2027-01-12T09:20:00Z', isTaken: false },
      { start: '2027-01-12T09:20:00Z', end: '2027-01-12T09:40:00Z', isTaken: true },
    ]);
    expect(days[4]?.slots).toHaveLength(1);
    expect(days[3]?.slots).toHaveLength(0);
  });
});
