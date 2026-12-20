import 'server-only';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { Temporal } from 'temporal-polyfill';
import type { WeeklyRule } from '@/shared/lib/generate-slots';
import { getDatabase } from './client';
import type { InstantRange } from './instant-range';
import { appointments, availabilityRules, doctors, timeOffPeriods } from './schema';

/** Everything slot generation needs for one doctor. */
export type DoctorAvailability = {
  timeZone: string;
  slotMinutes: number;
  rules: WeeklyRule[];
  timeOff: InstantRange[];
  booked: InstantRange[];
};

function overlapsRange(column: AnyPgColumn, from: Temporal.Instant, to: Temporal.Instant) {
  return sql`${column} && tstzrange(${from.toString()}::timestamptz, ${to.toString()}::timestamptz, '[)')`;
}

/** Loads rules, time off and booked appointments for several doctors in three queries. */
export async function loadAvailability(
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
