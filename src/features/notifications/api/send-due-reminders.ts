import 'server-only';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { Temporal } from 'temporal-polyfill';
import { REMINDER_LEAD_HOURS } from '@/shared/config/policies';
import { getDatabase } from '@/shared/db/client';
import { appointments } from '@/shared/db/schema';
import { sendAppointmentEmail } from '@/shared/email/send-appointment-email';
import { reportServerError } from '@/shared/monitoring/report-server-error';

export type ReminderRun = { sent: number; failed: number };

/**
 * Sends the reminder email for every booked appointment that is due one (`isReminderDue` in
 * the policies: under 24 hours away, booked further ahead than that, none sent yet). Each
 * appointment is claimed by setting `reminder_sent_at` in the same statement that finds it,
 * so two overlapping runs never send the same reminder twice. If an email fails, its claim is
 * released and the next hourly run tries again.
 */
export async function sendDueReminders(now: Temporal.Instant): Promise<ReminderRun> {
  const database = getDatabase();
  const nowValue = now.toString();
  const claimed = await database
    .update(appointments)
    .set({ reminderSentAt: new Date(now.epochMilliseconds) })
    .where(
      and(
        eq(appointments.status, 'booked'),
        isNull(appointments.reminderSentAt),
        sql`lower(${appointments.period}) > ${nowValue}::timestamptz`,
        sql`lower(${appointments.period}) <= ${nowValue}::timestamptz + make_interval(hours => ${REMINDER_LEAD_HOURS})`,
        sql`${appointments.createdAt} <= lower(${appointments.period}) - make_interval(hours => ${REMINDER_LEAD_HOURS})`,
      ),
    )
    .returning({ id: appointments.id });

  const failedIds: string[] = [];
  for (const { id } of claimed) {
    try {
      await sendAppointmentEmail({ appointmentId: id, kind: 'reminder' });
    } catch (error) {
      await reportServerError(`Reminder for appointment ${id} failed`, error, {
        route: '/api/cron/reminders',
        role: 'system',
      });
      failedIds.push(id);
    }
  }
  if (failedIds.length > 0) {
    await database
      .update(appointments)
      .set({ reminderSentAt: null })
      .where(inArray(appointments.id, failedIds));
  }
  return { sent: claimed.length - failedIds.length, failed: failedIds.length };
}
