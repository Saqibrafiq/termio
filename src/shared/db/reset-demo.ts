import 'server-only';
import { and, eq, inArray, lt, ne } from 'drizzle-orm';
import { Temporal } from 'temporal-polyfill';
import type { Database } from './create-database';
import {
  appointments,
  availabilityRules,
  doctors,
  outboxEmails,
  rateLimits,
  session,
  timeOffPeriods,
  user,
  verification,
} from './schema';
import { buildSeedData } from './seed/build-seed-data';

/** Demo patients older than this are deleted, with their appointments and sessions. */
export const DEMO_PATIENT_LIFETIME_HOURS = 24;

export type DemoResetSummary = {
  deletedPatients: number;
  seededAppointments: number;
  skippedSeedAppointments: number;
  movedTimeOffPeriods: number;
  deletedRateLimits: number;
  deletedOutboxEmails: number;
  deletedSessions: number;
  /** Doctors whose cached profile should be refreshed. */
  doctorIds: string[];
};

function overlaps(
  a: { start: Temporal.Instant; end: Temporal.Instant },
  b: { start: Temporal.Instant; end: Temporal.Instant },
): boolean {
  return (
    Temporal.Instant.compare(a.start, b.end) < 0 && Temporal.Instant.compare(b.start, a.end) < 0
  );
}

/**
 * The nightly demo reset. Restores what visitors can change without touching visitors who
 * are using the demo right now:
 *
 * - deletes demo patients older than 24 hours (their appointments and sessions cascade);
 * - puts Dr. Hoffmann back to the seed: weekly hours, appointment length, no time off, and a
 *   fresh calendar of fictional patients for this week and next, skipping times that a
 *   current demo patient has booked;
 * - moves the other doctors' time off to the seed's dates relative to `now`;
 * - deletes old rate-limit windows, outbox emails and expired sessions.
 *
 * Doctors are matched by slug, so it also works on a database seeded by an older version.
 * Runs in one transaction; the same `now` always gives the same result.
 */
export async function resetDemoData({
  database,
  now,
}: {
  database: Database;
  now: Temporal.Instant;
}): Promise<DemoResetSummary> {
  const seed = buildSeedData({ now });
  const cutoff = new Date(now.subtract({ hours: DEMO_PATIENT_LIFETIME_HOURS }).epochMilliseconds);
  const nowDate = new Date(now.epochMilliseconds);

  return database.transaction(async (transaction) => {
    const deletedPatients = await transaction
      .delete(user)
      .where(and(eq(user.role, 'patient'), eq(user.isDemo, true), lt(user.createdAt, cutoff)))
      .returning({ id: user.id });

    // Seed ids -> ids in this database, by slug.
    const rows = await transaction.select({ id: doctors.id, slug: doctors.slug }).from(doctors);
    const idBySlug = new Map(rows.map((row) => [row.slug, row.id]));
    const databaseIdOf = new Map<string, string>();
    for (const doctor of seed.doctors) {
      const id = idBySlug.get(doctor.slug);
      if (id && doctor.id) databaseIdOf.set(doctor.id, id);
    }

    const seedDemoDoctor = seed.doctors[0];
    const demoDoctorId = seedDemoDoctor?.id ? databaseIdOf.get(seedDemoDoctor.id) : undefined;
    if (!seedDemoDoctor || !demoDoctorId) {
      throw new Error('The demo doctor is missing. Run pnpm db:seed first.');
    }

    // Dr. Hoffmann: appointment length, weekly hours and no time off.
    await transaction
      .update(doctors)
      .set({ slotMinutes: seedDemoDoctor.slotMinutes })
      .where(eq(doctors.id, demoDoctorId));
    await transaction.delete(availabilityRules).where(eq(availabilityRules.doctorId, demoDoctorId));
    await transaction
      .insert(availabilityRules)
      .values(
        seed.availabilityRules
          .filter((rule) => rule.doctorId === seedDemoDoctor.id)
          .map((rule) => ({ ...rule, doctorId: demoDoctorId })),
      );
    await transaction.delete(timeOffPeriods).where(eq(timeOffPeriods.doctorId, demoDoctorId));

    // Her calendar of fictional patients, rebuilt around the bookings of current visitors.
    const seedPatients = seed.users.filter((row) => row.role === 'patient');
    const seedPatientIds = seedPatients.map((row) => row.id).filter((id) => id !== undefined);
    if (seedPatients.length > 0) {
      await transaction.insert(user).values(seedPatients).onConflictDoNothing();
    }
    await transaction
      .delete(appointments)
      .where(
        and(
          eq(appointments.doctorId, demoDoctorId),
          inArray(appointments.patientId, seedPatientIds),
        ),
      );
    const kept = await transaction
      .select({ period: appointments.period })
      .from(appointments)
      .where(and(eq(appointments.doctorId, demoDoctorId), ne(appointments.status, 'cancelled')));
    const seedAppointments = seed.appointments.map((row) => ({ ...row, doctorId: demoDoctorId }));
    const freeOfVisitors = seedAppointments.filter(
      (row) => !kept.some(({ period }) => overlaps(period, row.period)),
    );
    if (freeOfVisitors.length > 0) {
      await transaction.insert(appointments).values(freeOfVisitors);
    }

    // The other doctors' time off, at the seed's dates relative to now.
    const otherDoctorIds = [...databaseIdOf.values()].filter((id) => id !== demoDoctorId);
    if (otherDoctorIds.length > 0) {
      await transaction
        .delete(timeOffPeriods)
        .where(inArray(timeOffPeriods.doctorId, otherDoctorIds));
    }
    const movedTimeOff = seed.timeOffPeriods.flatMap((row) => {
      const doctorId = databaseIdOf.get(row.doctorId);
      return doctorId && doctorId !== demoDoctorId ? [{ ...row, doctorId }] : [];
    });
    if (movedTimeOff.length > 0) await transaction.insert(timeOffPeriods).values(movedTimeOff);

    const deletedRateLimits = await transaction
      .delete(rateLimits)
      .where(lt(rateLimits.windowStart, cutoff))
      .returning({ key: rateLimits.key });
    const deletedOutboxEmails = await transaction
      .delete(outboxEmails)
      .where(lt(outboxEmails.sentAt, cutoff))
      .returning({ id: outboxEmails.id });
    const deletedSessions = await transaction
      .delete(session)
      .where(lt(session.expiresAt, nowDate))
      .returning({ id: session.id });
    await transaction.delete(verification).where(lt(verification.expiresAt, nowDate));

    return {
      deletedPatients: deletedPatients.length,
      seededAppointments: freeOfVisitors.length,
      skippedSeedAppointments: seedAppointments.length - freeOfVisitors.length,
      movedTimeOffPeriods: movedTimeOff.length,
      deletedRateLimits: deletedRateLimits.length,
      deletedOutboxEmails: deletedOutboxEmails.length,
      deletedSessions: deletedSessions.length,
      doctorIds: rows.map((row) => row.id),
    };
  });
}
