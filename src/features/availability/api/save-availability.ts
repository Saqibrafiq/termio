import 'server-only';
import { and, eq, gte, inArray, isNull, lt, or, TransactionRollbackError } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';
import type { SessionUser } from '@/shared/auth/session-user';
import { getDatabase } from '@/shared/db/client';
import { availabilityRules, doctors, timeOffPeriods } from '@/shared/db/schema';
import { actionFailure, type ActionResult } from '@/shared/lib/action-result';
import {
  findTimeOffError,
  saveAvailabilitySchema,
  toTimeOffRange,
  toWeeklyRules,
} from '../lib/availability-form';
import { getAvailabilityDoctor } from './queries';

export type SaveAvailabilityResult = ActionResult<{ doctorId: string; slug: string }>;

/**
 * Saves the signed-in doctor's availability in one transaction: weekly hours (when changed),
 * appointment length, and time off added or removed. New hours apply from today; the rules
 * before end yesterday, so past days keep the hours they had. Booked appointments are never
 * touched, even inside new time off.
 */
export async function saveAvailability({
  input,
  user,
  now,
}: {
  input: unknown;
  user: SessionUser | null;
  now: Temporal.Instant;
}): Promise<SaveAvailabilityResult> {
  const parsed = saveAvailabilitySchema.safeParse(input);
  if (!parsed.success) {
    const { formErrors, fieldErrors } = z.flattenError(parsed.error);
    return actionFailure(
      'VALIDATION',
      formErrors[0] ?? Object.values(fieldErrors).flat()[0] ?? 'Please check your changes.',
      fieldErrors,
    );
  }
  if (!user) return actionFailure('UNAUTHORIZED', 'Please sign in to change your availability.');
  if (user.role !== 'doctor') {
    return actionFailure('FORBIDDEN', 'Only doctors can change availability.');
  }
  const doctor = await getAvailabilityDoctor(user.id);
  if (!doctor) return actionFailure('FORBIDDEN', 'This account has no doctor profile.');

  const today = now.toZonedDateTimeISO(doctor.timeZone).toPlainDate();
  const { slotMinutes, weeklyHours, newTimeOff, removedTimeOffIds } = parsed.data;
  for (const entry of newTimeOff) {
    const error = findTimeOffError(entry, today.toString());
    if (error) return actionFailure('VALIDATION', error, { newTimeOff: [error] });
  }

  const isRemovedAll = await getDatabase()
    .transaction(async (transaction) => {
      if (removedTimeOffIds.length > 0) {
        const removed = await transaction
          .delete(timeOffPeriods)
          .where(
            and(
              eq(timeOffPeriods.doctorId, doctor.id),
              inArray(timeOffPeriods.id, removedTimeOffIds),
            ),
          )
          .returning({ id: timeOffPeriods.id });
        if (removed.length !== new Set(removedTimeOffIds).size) {
          transaction.rollback();
        }
      }

      if (weeklyHours) {
        const todayIso = today.toString();
        const yesterday = today.subtract({ days: 1 }).toString();
        const isOwn = eq(availabilityRules.doctorId, doctor.id);
        // Rules that start today or later are replaced; older ones end yesterday.
        await transaction
          .delete(availabilityRules)
          .where(and(isOwn, gte(availabilityRules.validFrom, todayIso)));
        await transaction
          .update(availabilityRules)
          .set({ validUntil: yesterday })
          .where(
            and(
              isOwn,
              lt(availabilityRules.validFrom, todayIso),
              or(isNull(availabilityRules.validUntil), gte(availabilityRules.validUntil, todayIso)),
            ),
          );
        const rules = toWeeklyRules(weeklyHours, todayIso);
        if (rules.length > 0) {
          await transaction
            .insert(availabilityRules)
            .values(rules.map((rule) => ({ ...rule, doctorId: doctor.id })));
        }
      }

      if (slotMinutes !== doctor.slotMinutes) {
        await transaction.update(doctors).set({ slotMinutes }).where(eq(doctors.id, doctor.id));
      }

      if (newTimeOff.length > 0) {
        await transaction.insert(timeOffPeriods).values(
          newTimeOff.map((entry) => ({
            doctorId: doctor.id,
            period: toTimeOffRange(entry, doctor.timeZone),
            reason: entry.reason || null,
          })),
        );
      }
      return true;
    })
    .catch((error: unknown) => {
      // `rollback()` throws to end the transaction: a time off to remove was not found.
      if (error instanceof TransactionRollbackError) return false;
      throw error;
    });

  if (!isRemovedAll) {
    return actionFailure(
      'NOT_FOUND',
      'Some time off could not be found. Reload the page and try again.',
    );
  }
  return { ok: true, data: { doctorId: doctor.id, slug: doctor.slug } };
}
