import { eq } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { SessionUser } from '@/shared/auth/session-user';
import { appointments, doctors, outboxEmails, specialties, user } from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import { sendAppointmentEmail } from '@/shared/email/send-appointment-email';
import { listOutboxMessages } from './queries';
import { sendDueReminders } from './send-due-reminders';

const { database, close } = createTestDatabase({ maxConnections: 2 });

const BERLIN = 'Europe/Berlin';
const LENA = '00000000-0000-4000-8000-000000000001';
const TOMORROW_MORNING = '00000000-0000-4000-8000-0000000000a1';
const THURSDAY = '00000000-0000-4000-8000-0000000000a2';
const BOOKED_LATE = '00000000-0000-4000-8000-0000000000a3';
const MIA_TOMORROW = '00000000-0000-4000-8000-0000000000a4';

const jonas: SessionUser = {
  id: 'patient-1',
  name: 'Jonas Weber (Demo)',
  role: 'patient',
  isDemo: true,
};
const mia: SessionUser = {
  id: 'patient-2',
  name: 'Mia Krüger (Demo)',
  role: 'patient',
  isDemo: true,
};
const lena: SessionUser = {
  id: 'doctor-1',
  name: 'Dr. Lena Hoffmann',
  role: 'doctor',
  isDemo: true,
};
const JONAS_EMAIL = 'jonas@demo.termio.invalid';

function berlin(dateTime: string) {
  return Temporal.PlainDateTime.from(dateTime).toZonedDateTime(BERLIN).toInstant();
}

function period(start: string, minutes = 20) {
  const startInstant = berlin(start);
  return { start: startInstant, end: startInstant.add({ minutes }) };
}

// Monday 11 January 2027, 12:00 in Berlin.
const now = berlin('2027-01-11T12:00');
const lastWeek = new Date('2027-01-04T09:00:00Z');

beforeEach(async () => {
  await resetTestDatabase(database);
  await database.insert(user).values([
    { id: jonas.id, name: jonas.name, email: JONAS_EMAIL, isDemo: true },
    { id: mia.id, name: mia.name, email: 'mia@demo.termio.invalid', isDemo: true },
    {
      id: lena.id,
      name: lena.name,
      email: 'lena@demo.termio.invalid',
      role: 'doctor',
      isDemo: true,
    },
  ]);
  const [specialty] = await database
    .insert(specialties)
    .values({ slug: 'general-practice', name: 'General practice' })
    .returning();
  await database.insert(doctors).values({
    id: LENA,
    userId: lena.id,
    specialtyId: specialty!.id,
    slug: 'lena-hoffmann',
    displayName: 'Dr. Lena Hoffmann',
    bio: 'Fictional doctor.',
    languages: ['de'],
    city: 'Erlangen',
    address: 'Hauptstraße 41, 91054 Erlangen',
    insurance: ['statutory'],
    practicePhone: '09131 555 0142',
    avatarSeed: 'lh',
    practiceName: 'Praxis Hoffmann',
  });
  await database.insert(appointments).values([
    // Tomorrow 10:20: 22h20m away, booked last week → due.
    {
      id: TOMORROW_MORNING,
      doctorId: LENA,
      patientId: jonas.id,
      period: period('2027-01-12T10:20'),
      createdAt: lastWeek,
    },
    // Thursday: more than 24h away → not yet.
    {
      id: THURSDAY,
      doctorId: LENA,
      patientId: jonas.id,
      period: period('2027-01-14T09:40'),
      createdAt: lastWeek,
    },
    // Tomorrow 09:00, booked an hour ago → the confirmation is fresh, no reminder.
    {
      id: BOOKED_LATE,
      doctorId: LENA,
      patientId: mia.id,
      period: period('2027-01-12T09:00'),
      createdAt: new Date(berlin('2027-01-11T11:00').epochMilliseconds),
    },
    // Tomorrow 11:00 for Mia, cancelled → never reminded.
    {
      id: MIA_TOMORROW,
      doctorId: LENA,
      patientId: mia.id,
      period: period('2027-01-12T11:00'),
      createdAt: lastWeek,
      status: 'cancelled',
      cancelledBy: 'patient',
    },
  ]);
});

afterAll(async () => {
  await close();
});

async function getAppointment(id: string) {
  const [row] = await database.select().from(appointments).where(eq(appointments.id, id));
  return row!;
}

describe('sendAppointmentEmail', () => {
  it('writes the email for a demo patient to the outbox', async () => {
    const delivery = await sendAppointmentEmail({
      appointmentId: THURSDAY,
      kind: 'confirmation',
    });

    expect(delivery).toBe('outbox');
    const [email] = await database.select().from(outboxEmails);
    expect(email).toMatchObject({
      toAddress: JONAS_EMAIL,
      kind: 'confirmation',
      appointmentId: THURSDAY,
      subject: 'Booked: Dr. Lena Hoffmann, Thu 14 Jan at 09:40',
    });
    expect(email!.html).toContain('Hi Jonas,');
    expect(email!.html).toContain(`http://localhost:3000/appointments/${THURSDAY}/ics`);
  });

  it('includes the old time in a reschedule email', async () => {
    await sendAppointmentEmail({
      appointmentId: THURSDAY,
      kind: 'reschedule',
      previousStart: berlin('2027-01-13T08:00'),
    });

    const [email] = await database.select().from(outboxEmails);
    expect(email!.html).toContain('Was: Wednesday, 13 January 2027 at 08:00');
  });

  it('quotes the doctor’s reason in a cancellation by the practice', async () => {
    await database
      .update(appointments)
      .set({ status: 'cancelled', cancelledBy: 'doctor', cancelReason: 'Training day' })
      .where(eq(appointments.id, THURSDAY));

    await sendAppointmentEmail({ appointmentId: THURSDAY, kind: 'cancellation' });

    const [email] = await database.select().from(outboxEmails);
    expect(email!.subject).toBe(
      'Cancelled by the practice: Dr. Lena Hoffmann, Thu 14 Jan at 09:40',
    );
    expect(email!.html).toContain('Training day');
  });

  it('does nothing for an appointment that no longer exists', async () => {
    await expect(
      sendAppointmentEmail({
        appointmentId: '00000000-0000-4000-8000-0000000000ff',
        kind: 'reminder',
      }),
    ).resolves.toBeNull();
    expect(await database.select().from(outboxEmails)).toHaveLength(0);
  });
});

describe('sendDueReminders', () => {
  it('reminds only appointments under 24 hours away that were booked further ahead', async () => {
    const run = await sendDueReminders(now);

    expect(run).toEqual({ sent: 1, failed: 0 });
    const emails = await database.select().from(outboxEmails);
    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({
      kind: 'reminder',
      appointmentId: TOMORROW_MORNING,
      subject: 'Reminder: Dr. Lena Hoffmann, Tue 12 Jan at 10:20',
    });
    expect((await getAppointment(TOMORROW_MORNING)).reminderSentAt).toEqual(
      new Date(now.epochMilliseconds),
    );
    expect((await getAppointment(THURSDAY)).reminderSentAt).toBeNull();
    expect((await getAppointment(BOOKED_LATE)).reminderSentAt).toBeNull();
    expect((await getAppointment(MIA_TOMORROW)).reminderSentAt).toBeNull();
  });

  it('never sends the same reminder twice, even when runs overlap', async () => {
    const runs = await Promise.all([sendDueReminders(now), sendDueReminders(now)]);
    const later = await sendDueReminders(now.add({ hours: 1 }));

    expect(runs.map((run) => run.sent).toSorted()).toEqual([0, 1]);
    expect(later.sent).toBe(0);
    expect(await database.select().from(outboxEmails)).toHaveLength(1);
  });

  it('catches up on a late run, but not after the appointment started', async () => {
    // Thursday 09:40 is due from Wednesday 09:40; this run comes late, at 11:00. The Tuesday
    // appointments have started by then.
    const late = await sendDueReminders(berlin('2027-01-13T11:00'));
    expect(late.sent).toBe(1);
    expect((await getAppointment(THURSDAY)).reminderSentAt).not.toBeNull();

    await resetReminders();
    const afterStart = await sendDueReminders(berlin('2027-01-14T10:00'));
    expect(afterStart.sent).toBe(0);
  });
});

async function resetReminders() {
  await database.update(appointments).set({ reminderSentAt: null });
  await database.delete(outboxEmails);
}

describe('listOutboxMessages', () => {
  beforeEach(async () => {
    await sendAppointmentEmail({ appointmentId: THURSDAY, kind: 'confirmation' });
    await sendAppointmentEmail({ appointmentId: BOOKED_LATE, kind: 'confirmation' });
  });

  it('shows a patient only the emails sent to them', async () => {
    const messages = await listOutboxMessages(jonas);

    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({ toAddress: JONAS_EMAIL, kind: 'confirmation' });
    expect(messages[0]!.sentAt).toMatch(/Z$/);
  });

  it('shows a doctor the emails about their appointments', async () => {
    expect(await listOutboxMessages(lena)).toHaveLength(2);
  });
});
