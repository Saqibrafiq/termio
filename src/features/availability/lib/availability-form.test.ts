import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  countSlotsOnFullDay,
  describeChanges,
  findBookedInTimeOff,
  findHoursErrors,
  findTimeOffError,
  formatTimeOffDates,
  getTimeOptions,
  hasHoursChanged,
  previewAvailabilityChange,
  saveAvailabilitySchema,
  suggestNextRange,
  summarizeDay,
  toDayHours,
  toTimeOffRange,
  type AvailabilitySettings,
  type DayHours,
} from './availability-form';

const TIME_ZONE = 'Europe/Berlin';
// Monday 11 January 2027, 07:00 in Berlin.
const now = Temporal.Instant.from('2027-01-11T06:00:00Z');

function week(overrides: Partial<Record<number, Partial<DayHours>>> = {}): DayHours[] {
  return [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    weekday,
    isOpen: weekday <= 5,
    ranges: weekday <= 5 ? [{ start: '08:00', end: '12:00' }] : [],
    ...overrides[weekday],
  }));
}

function settings(overrides: Partial<AvailabilitySettings> = {}): AvailabilitySettings {
  return {
    timeZone: TIME_ZONE,
    slotMinutes: 20,
    days: week(),
    timeOff: [],
    booked: [],
    today: '2027-01-11',
    ...overrides,
  };
}

describe('weekly hours in the editor', () => {
  it('turns rules into seven days, Monday first, with sorted ranges', () => {
    const days = toDayHours([
      { weekday: 1, startLocal: '14:00:00', endLocal: '18:00:00' },
      { weekday: 1, startLocal: '08:00:00', endLocal: '12:00:00' },
      { weekday: 5, startLocal: '08:00:00', endLocal: '13:00:00' },
    ]);
    expect(days).toHaveLength(7);
    expect(days[0]).toEqual({
      weekday: 1,
      isOpen: true,
      ranges: [
        { start: '08:00', end: '12:00' },
        { start: '14:00', end: '18:00' },
      ],
    });
    expect(days[1]).toEqual({ weekday: 2, isOpen: false, ranges: [] });
  });

  it('offers quarter hours from 06:00 to 22:00 and keeps an unusual saved time', () => {
    const options = getTimeOptions();
    expect(options[0]).toBe('06:00');
    expect(options.at(-1)).toBe('22:00');
    expect(options).toHaveLength(65);
    expect(getTimeOptions('07:10')).toContain('07:10');
  });

  it('suggests the next range an hour after the last one', () => {
    expect(suggestNextRange([])).toEqual({ start: '08:00', end: '12:00' });
    expect(suggestNextRange([{ start: '08:00', end: '12:00' }])).toEqual({
      start: '13:00',
      end: '17:00',
    });
  });

  it('summarizes a day', () => {
    expect(
      summarizeDay({
        weekday: 1,
        isOpen: true,
        ranges: [
          { start: '08:00', end: '12:00' },
          { start: '14:00', end: '18:00' },
        ],
      }),
    ).toBe('08:00–12:00 · 14:00–18:00');
    expect(summarizeDay({ weekday: 6, isOpen: false, ranges: [] })).toBe('Unavailable');
  });

  it('counts the slots on the longest day', () => {
    const days = week({
      1: {
        ranges: [
          { start: '08:00', end: '12:00' },
          { start: '14:00', end: '18:00' },
        ],
      },
    });
    expect(countSlotsOnFullDay(days, 20)).toBe(24);
    expect(countSlotsOnFullDay(days, 30)).toBe(16);
    expect(
      countSlotsOnFullDay(
        week({
          1: { isOpen: false },
          2: { isOpen: false },
          3: { isOpen: false },
          4: { isOpen: false },
          5: { isOpen: false },
        }),
        20,
      ),
    ).toBe(0);
  });
});

describe('validating weekly hours', () => {
  it('accepts separate ranges and ignores closed days', () => {
    const days = week({
      1: {
        ranges: [
          { start: '08:00', end: '12:00' },
          { start: '12:00', end: '18:00' },
        ],
      },
      6: { isOpen: false, ranges: [{ start: '10:00', end: '09:00' }] },
    });
    expect(findHoursErrors(days)).toEqual([]);
  });

  it('rejects an end before the start', () => {
    expect(findHoursErrors(week({ 2: { ranges: [{ start: '12:00', end: '08:00' }] } }))).toEqual([
      {
        weekday: 2,
        rangeIndex: 0,
        field: 'end',
        message: 'Tuesday: the end must be after 12:00.',
      },
    ]);
  });

  it('rejects overlapping ranges on the later range', () => {
    const errors = findHoursErrors(
      week({
        4: {
          ranges: [
            { start: '08:00', end: '12:00' },
            { start: '11:00', end: '15:00' },
          ],
        },
      }),
    );
    expect(errors).toEqual([
      {
        weekday: 4,
        rangeIndex: 1,
        field: 'start',
        message: 'Thursday: 11:00–15:00 overlaps 08:00–12:00.',
      },
    ]);
  });

  it('asks for hours on an open day without any', () => {
    expect(findHoursErrors(week({ 3: { ranges: [] } }))[0]?.message).toBe(
      'Wednesday: add hours or turn the day off.',
    );
  });

  it('notices changed hours', () => {
    expect(hasHoursChanged(week(), week())).toBe(false);
    expect(
      hasHoursChanged(
        week(),
        week({ 6: { isOpen: false, ranges: [{ start: '09:00', end: '10:00' }] } }),
      ),
    ).toBe(false);
    expect(
      hasHoursChanged(week(), week({ 1: { ranges: [{ start: '08:00', end: '13:00' }] } })),
    ).toBe(true);
    expect(hasHoursChanged(week(), week({ 2: { isOpen: false } }))).toBe(true);
  });
});

describe('time off', () => {
  it('names its days briefly', () => {
    expect(formatTimeOffDates({ from: '2027-03-05', to: '2027-03-05' })).toBe('Fri 5 Mar');
    expect(formatTimeOffDates({ from: '2027-02-22', to: '2027-02-26' })).toBe(
      'Mon 22 – Fri 26 Feb',
    );
    expect(formatTimeOffDates({ from: '2027-02-26', to: '2027-03-02' })).toBe(
      'Fri 26 Feb – Tue 2 Mar',
    );
  });

  it('needs both days, not in the past, in order', () => {
    expect(findTimeOffError({ from: '', to: '', reason: '' }, '2027-01-11')).toBe(
      'Choose the first and the last day.',
    );
    expect(
      findTimeOffError({ from: '2027-01-10', to: '2027-01-12', reason: '' }, '2027-01-11'),
    ).toBe('Time off can start today at the earliest.');
    expect(
      findTimeOffError({ from: '2027-01-14', to: '2027-01-12', reason: '' }, '2027-01-11'),
    ).toBe('The last day must be on or after the first day.');
    expect(
      findTimeOffError({ from: '2027-01-11', to: '2027-01-11', reason: '' }, '2027-01-11'),
    ).toBeNull();
  });

  it('covers whole local days, also across a DST change', () => {
    const range = toTimeOffRange({ from: '2027-03-27', to: '2027-03-28' }, TIME_ZONE);
    expect(range.start.toString()).toBe('2027-03-26T23:00:00Z');
    expect(range.end.toString()).toBe('2027-03-28T22:00:00Z');
  });

  it('finds booked appointments inside time off', () => {
    const booked = [
      {
        id: 'a',
        start: '2027-01-14T08:00:00Z',
        end: '2027-01-14T08:20:00Z',
        patientName: 'Paul Lang',
      },
      {
        id: 'b',
        start: '2027-01-16T08:00:00Z',
        end: '2027-01-16T08:20:00Z',
        patientName: 'Rita Becker',
      },
    ];
    expect(
      findBookedInTimeOff({ from: '2027-01-14', to: '2027-01-15' }, booked, TIME_ZONE).map(
        (visit) => visit.id,
      ),
    ).toEqual(['a']);
  });
});

describe('previewing a change', () => {
  it('counts the free times that time off removes', () => {
    const preview = previewAvailabilityChange({
      settings: settings(),
      draft: {
        days: week(),
        slotMinutes: 20,
        newTimeOff: [{ from: '2027-01-12', to: '2027-01-12', reason: '' }],
        removedTimeOffIds: [],
      },
      now,
    });
    // Tuesday 08:00–12:00 in 20-minute slots.
    expect(preview).toEqual({ removedFreeSlots: 12, addedFreeSlots: 0 });
  });

  it('does not count booked times as removed', () => {
    const preview = previewAvailabilityChange({
      settings: settings({
        booked: [
          {
            id: 'a',
            start: '2027-01-12T07:00:00Z',
            end: '2027-01-12T07:20:00Z',
            patientName: 'Paul Lang',
          },
        ],
      }),
      draft: {
        days: week(),
        slotMinutes: 20,
        newTimeOff: [{ from: '2027-01-12', to: '2027-01-12', reason: '' }],
        removedTimeOffIds: [],
      },
      now,
    });
    expect(preview.removedFreeSlots).toBe(11);
  });

  it('counts free times added by longer hours and removed time off', () => {
    const preview = previewAvailabilityChange({
      settings: settings({
        timeOff: [{ id: 'off', from: '2027-01-13', to: '2027-01-13', reason: null }],
      }),
      draft: {
        days: week(),
        slotMinutes: 20,
        newTimeOff: [],
        removedTimeOffIds: ['off'],
      },
      now,
    });
    expect(preview).toEqual({ removedFreeSlots: 0, addedFreeSlots: 12 });
  });

  it('describes the changes for the unsaved-changes bar', () => {
    const base = settings();
    expect(
      describeChanges(base, {
        days: week({ 4: { ranges: [{ start: '08:00', end: '19:00' }] } }),
        slotMinutes: 20,
        newTimeOff: [{ from: '2027-01-28', to: '2027-01-29', reason: '' }],
        removedTimeOffIds: [],
      }),
    ).toEqual(['Thursday hours', 'new time off']);
    expect(
      describeChanges(base, {
        days: week({ 1: { isOpen: false }, 2: { isOpen: false } }),
        slotMinutes: 30,
        newTimeOff: [],
        removedTimeOffIds: ['x'],
      }),
    ).toEqual(['weekly hours', 'appointment length', 'time off removed']);
  });
});

describe('the save schema', () => {
  const valid = {
    slotMinutes: 20,
    weeklyHours: week(),
    newTimeOff: [{ from: '2027-01-28', to: '2027-01-29', reason: ' Medical conference ' }],
    removedTimeOffIds: [],
  };

  it('accepts a valid draft and trims the reason', () => {
    const parsed = saveAvailabilitySchema.parse(valid);
    expect(parsed.newTimeOff[0]?.reason).toBe('Medical conference');
  });

  it('accepts unchanged hours as null', () => {
    expect(saveAvailabilitySchema.safeParse({ ...valid, weeklyHours: null }).success).toBe(true);
  });

  it('rejects a slot length that is not offered', () => {
    expect(saveAvailabilitySchema.safeParse({ ...valid, slotMinutes: 25 }).success).toBe(false);
  });

  it('rejects overlapping hours and reversed time off', () => {
    const overlapping = week({
      1: {
        ranges: [
          { start: '08:00', end: '12:00' },
          { start: '10:00', end: '14:00' },
        ],
      },
    });
    expect(saveAvailabilitySchema.safeParse({ ...valid, weeklyHours: overlapping }).success).toBe(
      false,
    );
    expect(
      saveAvailabilitySchema.safeParse({
        ...valid,
        newTimeOff: [{ from: '2027-01-29', to: '2027-01-28', reason: '' }],
      }).success,
    ).toBe(false);
  });

  it('rejects a week with a missing or repeated weekday', () => {
    const repeated = week().map((day) => (day.weekday === 7 ? { ...day, weekday: 6 } : day));
    expect(saveAvailabilitySchema.safeParse({ ...valid, weeklyHours: repeated }).success).toBe(
      false,
    );
  });
});
