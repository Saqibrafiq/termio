import 'server-only';
import { desc, eq, or } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import type { SessionUser } from '@/shared/auth/session-user';
import { getDatabase } from '@/shared/db/client';
import { appointments, doctors, outboxEmails, user } from '@/shared/db/schema';
import type { OutboxMessage } from '../lib/outbox-message';

/** Enough for a demo session; older emails are still in the table. */
const OUTBOX_LIMIT = 50;

/**
 * The outbox as one person may see it, newest first: a patient sees the emails sent to their
 * own address; a doctor sees the emails their patients got about appointments with them.
 */
export async function listOutboxMessages(viewer: SessionUser): Promise<OutboxMessage[]> {
  const database = getDatabase();
  const isVisible =
    viewer.role === 'doctor'
      ? eq(doctors.userId, viewer.id)
      : or(eq(user.id, viewer.id), eq(appointments.patientId, viewer.id));
  const rows = await database
    .select({
      id: outboxEmails.id,
      toAddress: outboxEmails.toAddress,
      subject: outboxEmails.subject,
      html: outboxEmails.html,
      kind: outboxEmails.kind,
      sentAt: outboxEmails.sentAt,
    })
    .from(outboxEmails)
    .leftJoin(appointments, eq(appointments.id, outboxEmails.appointmentId))
    .leftJoin(doctors, eq(doctors.id, appointments.doctorId))
    .leftJoin(user, eq(user.email, outboxEmails.toAddress))
    .where(isVisible)
    .orderBy(desc(outboxEmails.sentAt))
    .limit(OUTBOX_LIMIT);
  return rows.map((row) => ({
    ...row,
    sentAt: Temporal.Instant.fromEpochMilliseconds(row.sentAt.getTime()).toString(),
  }));
}
