import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { createRandom } from '@/shared/db/seed/random';
import {
  generateSlots,
  type GenerateSlotsInput,
  type Slot,
  type WeeklyRule,
} from './generate-slots';

const BERLIN = 'Europe/Berlin';

function rule(weekday: number, startLocal: string, endLocal: string, extra?: Partial<WeeklyRule>) {
  return { weekday, startLocal, endLocal, validFrom: '2026-01-01', validUntil: null, ...extra };
}

function allWeek(start: string, end: string) {
  return [1, 2, 3, 4, 5, 6, 7].map((weekday) => rule(weekday, start, end));
}

/** Minutes after midnight as `HH:MM`. */
function formatMinutes(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Instant for a Berlin wall-clock time, e.g. `berlin('2027-01-12T08:00')`. */
function berlin(dateTime: string): Temporal.Instant {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(BERLIN).toInstant();
}

function range(start: string, end: string) {
  return { start: berlin(start), end: berlin(end) };
}

/** Slots as Berlin wall-clock strings, e.g. `2027-01-12 08:00`. */
function localStarts(slots: Slot[]): string[] {
  return slots.map((slot) => {
    const local = slot.start.toZonedDateTimeISO(BERLIN);
    return `${local.toPlainDate().toString()} ${local.toPlainTime().toString().slice(0, 5)}`;
  });
}

function hasOverlaps(slots: Slot[]): boolean {
  return slots.some((slot, index) =>
    slots
      .slice(index + 1)
      .some(
        (other) =>
          Temporal.Instant.compare(slot.start, other.end) < 0 &&
          Temporal.Instant.compare(other.start, slot.end) < 0,
      ),
  );
}

// Monday 11 January 2027, 00:00 in Berlin: everything on Tuesday is well past the lead time.
const monday = berlin('2027-01-11T00:00');

function generate(input: Partial<GenerateSlotsInput>): Slot[] {
  return generateSlots({
    rules: [],
    timeOff: [],
    booked: [],
    doctorTimeZone: BERLIN,
    slotMinutes: 20,
    from: berlin('2027-01-12T00:00'),
    to: berlin('2027-01-13T00:00'),
    now: monday,
    ...input,
  });
}

describe('generateSlots', () => {
  it('cuts a weekday rule into slots of the doctor’s length', () => {
    const slots = generate({ rules: [rule(2, '08:00', '09:00')] });
    expect(localStarts(slots)).toEqual([
      '2027-01-12 08:00',
      '2027-01-12 08:20',
      '2027-01-12 08:40',
    ]);
    expect(slots[0]?.start.toString()).toBe('2027-01-12T07:00:00Z');
    expect(slots[0]?.end.toString()).toBe('2027-01-12T07:20:00Z');
  });

  it('leaves the lunch break between two rules free', () => {
    const slots = generate({
      rules: [rule(2, '14:00', '15:00'), rule(2, '08:00', '12:00')],
    });
    expect(slots).toHaveLength(12 + 3);
    expect(
      localStarts(slots).filter(
        (start) => start >= '2027-01-12 12:00' && start < '2027-01-12 14:00',
      ),
    ).toEqual([]);
    expect(localStarts(slots)[12]).toBe('2027-01-12 14:00');
  });

  it('drops a final piece shorter than a slot', () => {
    expect(generate({ rules: [rule(2, '08:00', '08:50')] })).toHaveLength(2);
  });

  it('ignores a rule whose validity ended in the past', () => {
    expect(generate({ rules: [rule(2, '08:00', '12:00', { validUntil: '2026-12-31' })] })).toEqual(
      [],
    );
  });

  it('ignores a rule that starts to apply later', () => {
    expect(generate({ rules: [rule(2, '08:00', '12:00', { validFrom: '2027-02-01' })] })).toEqual(
      [],
    );
  });

  it('applies a rule on the last day it is valid', () => {
    expect(
      generate({ rules: [rule(2, '08:00', '09:00', { validUntil: '2027-01-12' })] }),
    ).toHaveLength(3);
  });

  it('removes slots that partly overlap a booked appointment', () => {
    const slots = generate({
      rules: [rule(2, '08:00', '09:00')],
      booked: [range('2027-01-12T08:10', '2027-01-12T08:30')],
    });
    expect(localStarts(slots)).toEqual(['2027-01-12 08:40']);
  });

  it('keeps slots that only touch a booked appointment', () => {
    const slots = generate({
      rules: [rule(2, '08:00', '09:00')],
      booked: [range('2027-01-12T08:20', '2027-01-12T08:40')],
    });
    expect(localStarts(slots)).toEqual(['2027-01-12 08:00', '2027-01-12 08:40']);
  });

  it('removes every slot inside time off that spans several days', () => {
    const weekdays = [1, 2, 3, 4, 5].map((weekday) => rule(weekday, '08:00', '09:00'));
    const slots = generate({
      rules: weekdays,
      timeOff: [range('2027-01-12T00:00', '2027-01-14T00:00')],
      from: berlin('2027-01-11T00:00'),
      to: berlin('2027-01-16T00:00'),
      now: berlin('2027-01-10T00:00'),
    });
    const days = new Set(localStarts(slots).map((start) => start.slice(0, 10)));
    expect([...days]).toEqual(['2027-01-11', '2027-01-14', '2027-01-15']);
  });

  it('returns slots sorted by start across rules and days', () => {
    const slots = generate({
      rules: [rule(3, '08:00', '08:40'), rule(2, '10:00', '10:40'), rule(2, '08:00', '08:40')],
      to: berlin('2027-01-14T00:00'),
    });
    expect(localStarts(slots)).toEqual([
      '2027-01-12 08:00',
      '2027-01-12 08:20',
      '2027-01-12 10:00',
      '2027-01-12 10:20',
      '2027-01-13 08:00',
      '2027-01-13 08:20',
    ]);
  });

  it('never returns overlapping slots even if rules overlap', () => {
    const slots = generate({ rules: [rule(2, '08:00', '09:00'), rule(2, '08:10', '09:10')] });
    expect(hasOverlaps(slots)).toBe(false);
  });

  describe('lead time and horizon', () => {
    it('offers nothing that starts within two hours of now', () => {
      const slots = generate({
        rules: [rule(2, '08:00', '12:00')],
        now: berlin('2027-01-12T07:30'),
      });
      expect(localStarts(slots)[0]).toBe('2027-01-12 09:40');
    });

    it('offers nothing that starts more than sixty days from now', () => {
      const now = berlin('2027-01-11T09:00');
      const slots = generate({
        rules: [1, 2, 3, 4, 5, 6, 7].map((weekday) => rule(weekday, '08:00', '12:00')),
        from: now,
        to: now.add({ hours: 24 * 90 }),
        now,
      });
      const latest = now.add({ hours: 24 * 60 });
      expect(slots.every((slot) => Temporal.Instant.compare(slot.start, latest) <= 0)).toBe(true);
      // Sixty days after Monday 09:00 is Friday 12 March, 09:00: the last start allowed.
      expect(localStarts(slots).at(-1)).toBe('2027-03-12 09:00');
    });

    it('is empty when the whole range lies before the lead time', () => {
      expect(
        generate({ rules: [rule(2, '08:00', '12:00')], now: berlin('2027-01-12T11:00') }),
      ).toEqual([]);
    });
  });

  describe('daylight saving time in Europe/Berlin', () => {
    it('skips the missing hour when clocks spring forward (28 March 2027)', () => {
      const slots = generate({
        rules: allWeek('01:00', '04:00'),
        from: berlin('2027-03-28T00:00'),
        to: berlin('2027-03-29T00:00'),
        now: berlin('2027-03-20T00:00'),
      });
      expect(localStarts(slots)).toEqual([
        '2027-03-28 01:00',
        '2027-03-28 01:20',
        '2027-03-28 01:40',
        '2027-03-28 03:00',
        '2027-03-28 03:20',
        '2027-03-28 03:40',
      ]);
      expect(hasOverlaps(slots)).toBe(false);
    });

    it('creates no duplicate or overlapping instants when clocks fall back (31 October 2027)', () => {
      const slots = generate({
        rules: allWeek('01:00', '04:00'),
        from: berlin('2027-10-31T00:00'),
        to: berlin('2027-11-01T00:00'),
        now: berlin('2027-10-20T00:00'),
      });
      const instants = slots.map((slot) => slot.start.toString());
      expect(new Set(instants).size).toBe(instants.length);
      expect(hasOverlaps(slots)).toBe(false);
      // 01:00 CEST to 04:00 CET is four real hours: twelve 20-minute slots.
      expect(slots).toHaveLength(12);
      expect(slots[0]?.start.toString()).toBe('2027-10-30T23:00:00Z');
      expect(slots.at(-1)?.end.toString()).toBe('2027-10-31T03:00:00Z');
    });

    it('keeps an ordinary rule at the same wall-clock time on both sides of the change', () => {
      const slots = generate({
        rules: allWeek('08:00', '08:20'),
        from: berlin('2027-03-27T00:00'),
        to: berlin('2027-03-30T00:00'),
        now: berlin('2027-03-20T00:00'),
      });
      expect(localStarts(slots)).toEqual([
        '2027-03-27 08:00',
        '2027-03-28 08:00',
        '2027-03-29 08:00',
      ]);
      expect(slots.map((slot) => slot.start.toString())).toEqual([
        '2027-03-27T07:00:00Z',
        '2027-03-28T06:00:00Z',
        '2027-03-29T06:00:00Z',
      ]);
    });
  });

  it('holds for random rules and bookings: no overlaps, every slot inside a rule and free', () => {
    const random = createRandom(42);
    for (let run = 0; run < 100; run++) {
      const rules = Array.from({ length: 1 + random.integer(5) }, () => {
        const startMinute = 6 * 60 + random.integer(10) * 30;
        const length = 30 + random.integer(16) * 15;
        return rule(
          1 + random.integer(7),
          formatMinutes(startMinute),
          formatMinutes(Math.min(startMinute + length, 23 * 60)),
        );
      });
      const slotMinutes = random.pick([10, 15, 20, 30, 50]);
      const booked = Array.from({ length: random.integer(6) }, () => {
        const start = berlin('2027-01-12T06:00').add({ minutes: random.integer(14 * 24 * 4) * 15 });
        return { start, end: start.add({ minutes: 15 + random.integer(4) * 15 }) };
      });
      const slots = generate({
        rules,
        booked,
        slotMinutes,
        from: berlin('2027-01-12T00:00'),
        to: berlin('2027-01-26T00:00'),
      });

      expect(hasOverlaps(slots)).toBe(false);
      for (const slot of slots) {
        const start = slot.start.toZonedDateTimeISO(BERLIN);
        const end = slot.end.toZonedDateTimeISO(BERLIN);
        const insideRule = rules.some(
          (candidate) =>
            candidate.weekday === start.dayOfWeek &&
            Temporal.PlainTime.compare(
              start.toPlainTime(),
              Temporal.PlainTime.from(candidate.startLocal),
            ) >= 0 &&
            Temporal.PlainTime.compare(
              end.toPlainTime(),
              Temporal.PlainTime.from(candidate.endLocal),
            ) <= 0 &&
            start.toPlainDate().equals(end.toPlainDate()),
        );
        expect(insideRule).toBe(true);
        expect(
          booked.some(
            (appointment) =>
              Temporal.Instant.compare(slot.start, appointment.end) < 0 &&
              Temporal.Instant.compare(appointment.start, slot.end) < 0,
          ),
        ).toBe(false);
      }
    }
  });
});
