import 'server-only';
import { and, asc, eq, sql } from 'drizzle-orm';
import { cache } from 'react';
import { Temporal } from 'temporal-polyfill';
import { getLatestBookableStart } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import { loadAvailability } from '@/shared/db/load-availability';
import { appointments, availabilityRules, doctors, timeOffPeriods, user } from '@/shared/db/schema';
import { generateSlots, type Slot, type WeeklyRule } from '@/shared/lib/generate-slots';
import { toDayHours, type AvailabilitySettings } from '../lib/availability-form';
import { getRulesInForce } from '../lib/opening-hours';
import { getWeekRange, groupWeekSlots, type DaySlots } from '../lib/week-slots';

/** The first day with free slots, in the doctor's time zone, and all free slots on it. */
export type NextAvailableDay = {
  /** ISO date in the doctor's time zone, e.g. `2027-01-12`. */
  date: string;
  slots: Slot[];
};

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

/** The signed-in doctor's profile, as the availability editor needs it. */
export type AvailabilityDoctor = {
  id: string;
  slug: string;
  timeZone: string;
  slotMinutes: number;
};

/** The doctor profile of a user account, or null. Deduplicated per request. */
export const getAvailabilityDoctor = cache(
  async (userId: string): Promise<AvailabilityDoctor | null> => {
    const [doctor] = await getDatabase()
      .select({
        id: doctors.id,
        slug: doctors.slug,
        timeZone: doctors.timezone,
        slotMinutes: doctors.slotMinutes,
      })
      .from(doctors)
      .where(eq(doctors.userId, userId));
    return doctor ?? null;
  },
);

/** The last local day a half-open range touches (its end is exclusive). */
function lastLocalDay(end: Temporal.Instant, timeZone: string): string {
  return end.subtract({ nanoseconds: 1 }).toZonedDateTimeISO(timeZone).toPlainDate().toString();
}

/**
 * What the availability editor starts from: the weekly hours in force today, the slot length,
 * time off that hasn't ended, and booked appointments from now on (to warn about time off).
 */
export async function getAvailabilitySettings({
  doctor,
  now,
}: {
  doctor: AvailabilityDoctor;
  now: Temporal.Instant;
}): Promise<AvailabilitySettings> {
  const today = now.toZonedDateTimeISO(doctor.timeZone).toPlainDate();
  const nowSql = sql`${now.toString()}::timestamptz`;
  const database = getDatabase();
  const [rules, timeOff, booked] = await Promise.all([
    listWeeklyRules({ doctorId: doctor.id, date: today }),
    database
      .select({
        id: timeOffPeriods.id,
        period: timeOffPeriods.period,
        reason: timeOffPeriods.reason,
      })
      .from(timeOffPeriods)
      .where(
        and(
          eq(timeOffPeriods.doctorId, doctor.id),
          sql`upper(${timeOffPeriods.period}) > ${nowSql}`,
        ),
      )
      .orderBy(asc(sql`lower(${timeOffPeriods.period})`)),
    database
      .select({ id: appointments.id, period: appointments.period, patientName: user.name })
      .from(appointments)
      .innerJoin(user, eq(user.id, appointments.patientId))
      .where(
        and(
          eq(appointments.doctorId, doctor.id),
          eq(appointments.status, 'booked'),
          sql`upper(${appointments.period}) > ${nowSql}`,
        ),
      )
      .orderBy(asc(sql`lower(${appointments.period})`)),
  ]);
  return {
    timeZone: doctor.timeZone,
    slotMinutes: doctor.slotMinutes,
    today: today.toString(),
    days: toDayHours(rules),
    timeOff: timeOff.map(({ id, period, reason }) => ({
      id,
      reason,
      from: period.start.toZonedDateTimeISO(doctor.timeZone).toPlainDate().toString(),
      to: lastLocalDay(period.end, doctor.timeZone),
    })),
    booked: booked.map(({ id, period, patientName }) => ({
      id,
      patientName,
      start: period.start.toString(),
      end: period.end.toString(),
    })),
  };
}
