import 'server-only';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { Temporal } from 'temporal-polyfill';
import { getLatestBookableStart } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import type { InstantRange } from '@/shared/db/instant-range';
import { appointments, availabilityRules, doctors, timeOffPeriods } from '@/shared/db/schema';
import { generateSlots, type Slot, type WeeklyRule } from '../lib/generate-slots';
import { getRulesInForce } from '../lib/opening-hours';
import { getWeekRange, groupWeekSlots, type DaySlots } from '../lib/week-slots';

/** Everything slot generation needs for one doctor. */
type DoctorAvailability = {
  timeZone: string;
  slotMinutes: number;
  rules: WeeklyRule[];
  timeOff: InstantRange[];
  booked: InstantRange[];
};

/** The first day with free slots, in the doctor's time zone, and all free slots on it. */
export type NextAvailableDay = {
  /** ISO date in the doctor's time zone, e.g. `2027-01-12`. */
  date: string;
  slots: Slot[];
};

function overlapsRange(column: AnyPgColumn, from: Temporal.Instant, to: Temporal.Instant) {
  return sql`${column} && tstzrange(${from.toString()}::timestamptz, ${to.toString()}::timestamptz, '[)')`;
}

/** Loads rules, time off and booked appointments for several doctors in three queries. */
async function loadAvailability(
  doctorIds: readonly string[],
  from: Temporal.Instant,
  to: Temporal.Instant,
): Promise<Map<string, DoctorAvailability>> {
  const result = new Map<string, DoctorAvailability>();
  if (doctorIds.length === 0) return result;
  const database = getDatabase();
  const ids = [...doctorIds];

  const [doctorRows, ruleRows, timeOffRows, bookedRows] = await Promise.all([
    database
      .select({ id: doctors.id, timeZone: doctors.timezone, slotMinutes: doctors.slotMinutes })
      .from(doctors)
      .where(inArray(doctors.id, ids)),
    database
      .select({
        doctorId: availabilityRules.doctorId,
        weekday: availabilityRules.weekday,
        startLocal: availabilityRules.startLocal,
        endLocal: availabilityRules.endLocal,
        validFrom: availabilityRules.validFrom,
        validUntil: availabilityRules.validUntil,
      })
      .from(availabilityRules)
      .where(inArray(availabilityRules.doctorId, ids)),
    database
      .select({ doctorId: timeOffPeriods.doctorId, period: timeOffPeriods.period })
      .from(timeOffPeriods)
      .where(
        and(inArray(timeOffPeriods.doctorId, ids), overlapsRange(timeOffPeriods.period, from, to)),
      ),
    database
      .select({ doctorId: appointments.doctorId, period: appointments.period })
      .from(appointments)
      .where(
        and(
          inArray(appointments.doctorId, ids),
          eq(appointments.status, 'booked'),
          overlapsRange(appointments.period, from, to),
        ),
      ),
  ]);

  for (const doctor of doctorRows) {
    result.set(doctor.id, {
      timeZone: doctor.timeZone,
      slotMinutes: doctor.slotMinutes,
      rules: [],
      timeOff: [],
      booked: [],
    });
  }
  for (const { doctorId, ...rule } of ruleRows) result.get(doctorId)?.rules.push(rule);
  for (const row of timeOffRows) result.get(row.doctorId)?.timeOff.push(row.period);
  for (const row of bookedRows) result.get(row.doctorId)?.booked.push(row.period);
  return result;
}

/** Free, bookable slots of one doctor in [from, to). Empty for an unknown doctor. */
export async function listDoctorSlots({
  doctorId,
  from,
  to,
  now,
}: {
  doctorId: string;
  from: Temporal.Instant;
  to: Temporal.Instant;
  now: Temporal.Instant;
}): Promise<Slot[]> {
  const availability = (await loadAvailability([doctorId], from, to)).get(doctorId);
  if (!availability) return [];
  return generateSlots({ ...availability, doctorTimeZone: availability.timeZone, from, to, now });
}

/**
 * One week (Monday to Sunday, doctor's time zone) of a doctor's bookable times for the slot
 * picker, with booked times marked as taken. Times before the lead time or past the booking
 * horizon are left out. Null for an unknown doctor.
 */
export async function listDoctorWeek({
  doctorId,
  weekStart,
  now,
}: {
  doctorId: string;
  weekStart: Temporal.PlainDate;
  now: Temporal.Instant;
}): Promise<{ timeZone: string; days: DaySlots[] } | null> {
  const [doctor] = await getDatabase()
    .select({ timeZone: doctors.timezone })
    .from(doctors)
    .where(eq(doctors.id, doctorId));
  if (!doctor) return null;
  const { from, to } = getWeekRange(weekStart, doctor.timeZone);
  const availability = (await loadAvailability([doctorId], from, to)).get(doctorId);
  if (!availability) return null;
  const input = { ...availability, doctorTimeZone: availability.timeZone, from, to, now };
  return {
    timeZone: availability.timeZone,
    days: groupWeekSlots({
      weekStart,
      timeZone: availability.timeZone,
      candidates: generateSlots({ ...input, booked: [] }),
      free: generateSlots(input),
    }),
  };
}

/** The weekly opening hours in force on a date, in the doctor's wall-clock time. */
export async function listWeeklyRules({
  doctorId,
  date,
}: {
  doctorId: string;
  date: Temporal.PlainDate;
}): Promise<WeeklyRule[]> {
  const rules = await getDatabase()
    .select({
      weekday: availabilityRules.weekday,
      startLocal: availabilityRules.startLocal,
      endLocal: availabilityRules.endLocal,
      validFrom: availabilityRules.validFrom,
      validUntil: availabilityRules.validUntil,
    })
    .from(availabilityRules)
    .where(eq(availabilityRules.doctorId, doctorId));
  return getRulesInForce(rules, date);
}

const SEARCH_STEP_DAYS = 7;

function earlier(first: Temporal.Instant, second: Temporal.Instant): Temporal.Instant {
  return Temporal.Instant.compare(first, second) <= 0 ? first : second;
}

function later(first: Temporal.Instant, second: Temporal.Instant): Temporal.Instant {
  return Temporal.Instant.compare(first, second) >= 0 ? first : second;
}

/**
 * For each doctor, the first day with free slots and all free slots on that day. Searches
 * the booking horizon, or only `within` when given (for "available on" and "this week"
 * filters). Doctors with nothing free are missing from the map. Loads all data once, then
 * searches week by week in memory.
 */
export async function findNextAvailableDays({
  doctorIds,
  now,
  within,
}: {
  doctorIds: readonly string[];
  now: Temporal.Instant;
  within?: { from: Temporal.Instant; to: Temporal.Instant };
}): Promise<Map<string, NextAvailableDay>> {
  // A day lies inside the horizon plus up to one day either side; load that much.
  const horizonEnd = getLatestBookableStart(now).add({ hours: 48 });
  const searchFrom = within ? later(now, within.from) : now;
  const searchTo = within ? earlier(horizonEnd, within.to) : horizonEnd;
  const result = new Map<string, NextAvailableDay>();
  if (Temporal.Instant.compare(searchFrom, searchTo) >= 0) return result;
  const availabilityByDoctor = await loadAvailability(doctorIds, searchFrom, searchTo);

  for (const [doctorId, availability] of availabilityByDoctor) {
    const input = { ...availability, doctorTimeZone: availability.timeZone, now };
    for (
      let from = searchFrom;
      Temporal.Instant.compare(from, searchTo) < 0;
      from = from.add({ hours: 24 * SEARCH_STEP_DAYS })
    ) {
      const [first] = generateSlots({
        ...input,
        from,
        to: earlier(from.add({ hours: 24 * SEARCH_STEP_DAYS }), searchTo),
      });
      if (!first) continue;
      const date = first.start.toZonedDateTimeISO(availability.timeZone).toPlainDate();
      const dayStart = date.toZonedDateTime({ timeZone: availability.timeZone }).toInstant();
      const dayEnd = date
        .add({ days: 1 })
        .toZonedDateTime({ timeZone: availability.timeZone })
        .toInstant();
      result.set(doctorId, {
        date: date.toString(),
        slots: generateSlots({
          ...input,
          from: later(dayStart, searchFrom),
          to: earlier(dayEnd, searchTo),
        }),
      });
      break;
    }
  }
  return result;
}

/**
 * How many free, bookable slots all doctors have together in [from, to), for the search
 * hero ("214 free appointments this week").
 */
export async function countFreeSlots({
  now,
  from,
  to,
}: {
  now: Temporal.Instant;
  from: Temporal.Instant;
  to: Temporal.Instant;
}): Promise<number> {
  const searchFrom = later(now, from);
  if (Temporal.Instant.compare(searchFrom, to) >= 0) return 0;
  const doctorRows = await getDatabase().select({ id: doctors.id }).from(doctors);
  const availabilityByDoctor = await loadAvailability(
    doctorRows.map((doctor) => doctor.id),
    searchFrom,
    to,
  );
  let count = 0;
  for (const availability of availabilityByDoctor.values()) {
    count += generateSlots({
      ...availability,
      doctorTimeZone: availability.timeZone,
      from: searchFrom,
      to,
      now,
    }).length;
  }
  return count;
}
