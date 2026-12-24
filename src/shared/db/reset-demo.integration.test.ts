import { and, eq, ne } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { resetDemoData } from './reset-demo';
import {
  appointments,
  availabilityRules,
  doctors,
  outboxEmails,
  rateLimits,
  session,
  specialties,
  timeOffPeriods,
  user,
} from './schema';
import { buildSeedData } from './seed/build-seed-data';
import { createTestDatabase, resetTestDatabase } from './testing/test-database';

const { database, close } = createTestDatabase({ maxConnections: 4 });

// Wednesday 13 January 2027, 13:00 in Berlin: part of the week is past, part to come.
const now = Temporal.Instant.from('2027-01-13T12:00:00Z');
const seed = buildSeedData({ now });
const hoursAgo = (hours: number) => new Date(now.subtract({ hours }).epochMilliseconds);

async function insertSeed() {
  await database.insert(specialties).values(seed.specialties);
  await database.insert(user).values(seed.users);
  await database.insert(doctors).values(seed.doctors);
  await database.insert(availabilityRules).values(seed.availabilityRules);
  await database.insert(timeOffPeriods).values(seed.timeOffPeriods);
  await database.insert(appointments).values(seed.appointments);
}

const demoDoctor = seed.doctors[0]!;
const otherDoctor = seed.doctors[1]!;

function demoPatient(id: string, createdAt: Date) {
  return {
    id,
    name: `${id} (Demo)`,
    email: `${id}@demo.termio.invalid`,
    role: 'patient' as const,
    isDemo: true,
    createdAt,
  };
}

/** A future booked seed appointment of Dr. Hoffmann. */
function futureSeedAppointment() {
  const row = seed.appointments.find(
    (appointment) =>
      appointment.status === 'booked' &&
      Temporal.Instant.compare(appointment.period.start, now.add({ hours: 24 })) > 0,
  );
  if (!row) throw new Error('The seed has no future appointment');
  return row;
}

/** What a day of visitors leaves behind. */
async function messUpTheDemo() {
  await database
    .insert(user)
    .values([demoPatient('old-visitor', hoursAgo(30)), demoPatient('new-visitor', hoursAgo(1))]);

  // The old visitor booked another doctor; it goes with them.
  await database.insert(appointments).values({
    doctorId: otherDoctor.id!,
    patientId: 'old-visitor',
    period: { start: now.add({ hours: 30 }), end: now.add({ hours: 30, minutes: 20 }) },
  });

  // Dr. Hoffmann cancelled a seed visit, and the new visitor booked that time.
  const freed = futureSeedAppointment();
  const demoVisits = await database
    .select({ id: appointments.id, period: appointments.period })
    .from(appointments)
    .where(eq(appointments.doctorId, demoDoctor.id!));
  const freedVisit = demoVisits.find((visit) => visit.period.start.equals(freed.period.start));
  await database
    .update(appointments)
    .set({ status: 'cancelled', cancelledBy: 'doctor', cancelReason: 'Training' })
    .where(eq(appointments.id, freedVisit!.id));
  await database.insert(appointments).values({
    doctorId: demoDoctor.id!,
    patientId: 'new-visitor',
    period: freed.period,
  });

  // She changed her hours, the appointment length and took time off.
  await database.update(doctors).set({ slotMinutes: 30 }).where(eq(doctors.id, demoDoctor.id!));
  await database.delete(availabilityRules).where(eq(availabilityRules.doctorId, demoDoctor.id!));
  await database.insert(availabilityRules).values({
    doctorId: demoDoctor.id!,
    weekday: 1,
    startLocal: '09:00',
    endLocal: '10:00',
    validFrom: '2027-01-13',
  });
  await database.insert(timeOffPeriods).values({
    doctorId: demoDoctor.id!,
    period: { start: now.add({ hours: 24 }), end: now.add({ hours: 48 }) },
    reason: 'Holiday',
  });

  await database.insert(rateLimits).values([
    { key: 'demo-login:address:old', windowStart: hoursAgo(48), attempts: 4 },
    { key: 'demo-login:address:new', windowStart: hoursAgo(1), attempts: 2 },
  ]);
  await database.insert(outboxEmails).values([
    {
      toAddress: 'a@demo.termio.invalid',
      subject: 'Old',
      html: '<p>Old</p>',
      kind: 'confirmation',
      sentAt: hoursAgo(48),
    },
    {
      toAddress: 'b@demo.termio.invalid',
      subject: 'New',
      html: '<p>New</p>',
      kind: 'confirmation',
      sentAt: hoursAgo(1),
    },
  ]);
  await database.insert(session).values([
    { id: 'expired', token: 'expired-token', userId: 'new-visitor', expiresAt: hoursAgo(1) },
    { id: 'current', token: 'current-token', userId: 'new-visitor', expiresAt: hoursAgo(-23) },
  ]);
}

async function demoDoctorState() {
  const [doctor] = await database.select().from(doctors).where(eq(doctors.id, demoDoctor.id!));
  const rules = await database
    .select({
      weekday: availabilityRules.weekday,
      start: availabilityRules.startLocal,
      end: availabilityRules.endLocal,
    })
    .from(availabilityRules)
    .where(eq(availabilityRules.doctorId, demoDoctor.id!));
  const timeOff = await database
    .select()
    .from(timeOffPeriods)
    .where(eq(timeOffPeriods.doctorId, demoDoctor.id!));
  const visits = await database
    .select()
    .from(appointments)
    .where(and(eq(appointments.doctorId, demoDoctor.id!), ne(appointments.status, 'cancelled')));
  return {
    slotMinutes: doctor?.slotMinutes,
    rules,
    timeOff,
    visits,
    calendar: visits
      .map((visit) => `${visit.period.start.toString()} ${visit.patientId} ${visit.status}`)
      .toSorted(),
  };
}

beforeEach(async () => {
  await resetTestDatabase(database);
  await insertSeed();
});
afterAll(() => close());

describe('resetDemoData', () => {
  it('deletes old demo patients and keeps the ones using the demo now', async () => {
    await messUpTheDemo();
    const summary = await resetDemoData({ database, now });

    expect(summary.deletedPatients).toBe(1);
    const visitors = await database.select({ id: user.id }).from(user).where(eq(user.isDemo, true));
    expect(visitors.map((row) => row.id)).not.toContain('old-visitor');
    expect(visitors.map((row) => row.id)).toContain('new-visitor');
    expect(
      await database.select().from(appointments).where(eq(appointments.patientId, 'old-visitor')),
    ).toHaveLength(0);
    expect(
      await database
        .select()
        .from(appointments)
        .where(and(eq(appointments.patientId, 'new-visitor'), eq(appointments.status, 'booked'))),
    ).toHaveLength(1);
  });

  it("puts Dr. Hoffmann's hours, appointment length, time off and calendar back", async () => {
    await messUpTheDemo();
    const summary = await resetDemoData({ database, now });
    const state = await demoDoctorState();

    expect(state.slotMinutes).toBe(20);
    expect(state.rules).toHaveLength(
      seed.availabilityRules.filter((rule) => rule.doctorId === demoDoctor.id).length,
    );
    expect(state.rules).not.toContainEqual({ weekday: 1, start: '09:00', end: '10:00' });
    expect(state.timeOff).toHaveLength(0);
    // Every seed visit is back except the one at the time the new visitor booked.
    expect(summary.skippedSeedAppointments).toBe(1);
    expect(summary.seededAppointments).toBe(seed.appointments.length - 1);
    expect(state.visits).toHaveLength(seed.appointments.length);
  });

  it("moves the other doctors' time off to the seed dates", async () => {
    await database.delete(timeOffPeriods);
    const summary = await resetDemoData({ database, now });
    expect(summary.movedTimeOffPeriods).toBe(seed.timeOffPeriods.length);
    expect(await database.select().from(timeOffPeriods)).toHaveLength(seed.timeOffPeriods.length);
  });

  it('removes old rate-limit windows, old outbox emails and expired sessions', async () => {
    await messUpTheDemo();
    const summary = await resetDemoData({ database, now });

    expect(summary).toMatchObject({
      deletedRateLimits: 1,
      deletedOutboxEmails: 1,
      deletedSessions: 1,
    });
    expect((await database.select().from(rateLimits)).map((row) => row.key)).toEqual([
      'demo-login:address:new',
    ]);
    expect((await database.select().from(outboxEmails)).map((row) => row.subject)).toEqual(['New']);
    expect((await database.select().from(session)).map((row) => row.id)).toEqual(['current']);
  });

  it('gives the same result when it runs twice', async () => {
    await messUpTheDemo();
    await resetDemoData({ database, now });
    const first = await demoDoctorState();
    const second = await resetDemoData({ database, now });
    const again = await demoDoctorState();
    expect(second.deletedPatients).toBe(0);
    expect(again.calendar).toEqual(first.calendar);
    expect(
      again.rules.toSorted((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start)),
    ).toEqual(
      first.rules.toSorted((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start)),
    );
  });

  it('refuses to run without the demo doctor', async () => {
    await database
      .update(doctors)
      .set({ slug: 'someone-else' })
      .where(eq(doctors.id, demoDoctor.id!));
    await expect(resetDemoData({ database, now })).rejects.toThrow('The demo doctor is missing');
  });
});
