import { Temporal } from 'temporal-polyfill';
import { getEarliestBookableStart, getLatestBookableStart } from '@/shared/config/policies';
import type { InstantRange } from '@/shared/db/instant-range';

/** A weekly rule in the doctor's wall-clock time, as stored in `availability_rules`. */
export type WeeklyRule = {
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  weekday: number;
  /** `HH:MM` or `HH:MM:SS`, local to the doctor's time zone. */
  startLocal: string;
  endLocal: string;
  /** ISO dates (inclusive); `validUntil` null means open-ended. */
  validFrom: string;
  validUntil: string | null;
};

export type Slot = InstantRange;

export type GenerateSlotsInput = {
  rules: readonly WeeklyRule[];
  timeOff: readonly InstantRange[];
  booked: readonly InstantRange[];
  doctorTimeZone: string;
  slotMinutes: number;
  /** Range to generate, half-open [from, to). */
  from: Temporal.Instant;
  to: Temporal.Instant;
  /** Injected; this function never reads the clock. */
  now: Temporal.Instant;
};

function overlaps(first: InstantRange, second: InstantRange): boolean {
  return (
    Temporal.Instant.compare(first.start, second.end) < 0 &&
    Temporal.Instant.compare(second.start, first.end) < 0
  );
}

function isRuleActiveOn(rule: WeeklyRule, date: Temporal.PlainDate): boolean {
  if (rule.weekday !== date.dayOfWeek) return false;
  if (Temporal.PlainDate.compare(date, Temporal.PlainDate.from(rule.validFrom)) < 0) return false;
  return (
    rule.validUntil === null ||
    Temporal.PlainDate.compare(date, Temporal.PlainDate.from(rule.validUntil)) <= 0
  );
}

function maxInstant(first: Temporal.Instant, second: Temporal.Instant): Temporal.Instant {
  return Temporal.Instant.compare(first, second) >= 0 ? first : second;
}

function minInstant(first: Temporal.Instant, second: Temporal.Instant): Temporal.Instant {
  return Temporal.Instant.compare(first, second) <= 0 ? first : second;
}

/**
 * Free, bookable slots for one doctor (PLAN §4, ADR 0004).
 *
 * Each local date's rules become real instants in the doctor's zone, then the rule is cut
 * into `slotMinutes` pieces in *elapsed* time. That keeps daylight-saving changes correct:
 * a rule over the spring-forward gap simply has fewer slots, and one over the fall-back
 * overlap has more, but no two slots ever share or overlap an instant.
 */
export function generateSlots({
  rules,
  timeOff,
  booked,
  doctorTimeZone,
  slotMinutes,
  from,
  to,
  now,
}: GenerateSlotsInput): Slot[] {
  const windowStart = maxInstant(from, getEarliestBookableStart(now));
  const latestStart = getLatestBookableStart(now);
  const windowEnd = minInstant(to, latestStart.add({ minutes: slotMinutes }));
  if (Temporal.Instant.compare(windowStart, windowEnd) >= 0) return [];

  const unavailable = [...timeOff, ...booked];
  const slots: Slot[] = [];
  const lastDate = windowEnd.toZonedDateTimeISO(doctorTimeZone).toPlainDate();

  for (
    let date = windowStart.toZonedDateTimeISO(doctorTimeZone).toPlainDate();
    Temporal.PlainDate.compare(date, lastDate) <= 0;
    date = date.add({ days: 1 })
  ) {
    for (const rule of rules) {
      if (!isRuleActiveOn(rule, date)) continue;
      const ruleStart = date
        .toZonedDateTime({ timeZone: doctorTimeZone, plainTime: rule.startLocal })
        .toInstant();
      const ruleEnd = date
        .toZonedDateTime({ timeZone: doctorTimeZone, plainTime: rule.endLocal })
        .toInstant();

      for (
        let start = ruleStart;
        Temporal.Instant.compare(start.add({ minutes: slotMinutes }), ruleEnd) <= 0;
        start = start.add({ minutes: slotMinutes })
      ) {
        const slot = { start, end: start.add({ minutes: slotMinutes }) };
        if (Temporal.Instant.compare(slot.start, windowStart) < 0) continue;
        if (Temporal.Instant.compare(slot.start, latestStart) > 0) continue;
        if (Temporal.Instant.compare(slot.end, windowEnd) > 0) continue;
        if (unavailable.some((range) => overlaps(slot, range))) continue;
        slots.push(slot);
      }
    }
  }

  slots.sort((first, second) => Temporal.Instant.compare(first.start, second.start));
  // Rules should not overlap (the editor validates that), but never return overlapping slots.
  const result: Slot[] = [];
  for (const slot of slots) {
    const previous = result.at(-1);
    if (!previous || !overlaps(previous, slot)) result.push(slot);
  }
  return result;
}
