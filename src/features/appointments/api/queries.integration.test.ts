import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { SessionUser } from '@/shared/auth/session-user';
import { appointments, doctors, specialties, user } from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import { getAppointmentCalendarEvent } from './queries';

const { database, close } = createTestDatabase({ maxConnections: 2 });

const LENA = '00000000-0000-4000-8000-000000000001';
const APPOINTMENT = '00000000-0000-4000-8000-0000000000a1';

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

beforeEach(async () => {
  await resetTestDatabase(database);
  await database.insert(user).values([
    { id: jonas.id, name: jonas.name, email: 'jonas@demo.termio.invalid', isDemo: true },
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
    practicePhone: '09131 0000 01',
    avatarSeed: 'lh',
    practiceName: 'Praxis Hoffmann',
  });
  await database.insert(appointments).values({
    id: APPOINTMENT,
    doctorId: LENA,
    patientId: jonas.id,
    period: {
      start: Temporal.Instant.from('2027-01-12T09:20:00Z'),
      end: Temporal.Instant.from('2027-01-12T09:40:00Z'),
    },
  });
});

afterAll(async () => {
  await close();
});

describe('getAppointmentCalendarEvent', () => {
  it('gives the patient their appointment as a calendar event', async () => {
    const result = await getAppointmentCalendarEvent({ id: APPOINTMENT, user: jonas });
    expect(result).toEqual({
      date: '2027-01-12',
      event: {
        id: APPOINTMENT,
        start: Temporal.Instant.from('2027-01-12T09:20:00Z'),
        end: Temporal.Instant.from('2027-01-12T09:40:00Z'),
        title: 'Appointment with Dr. Lena Hoffmann',
        location: 'Praxis Hoffmann, Hauptstraße 41, 91054 Erlangen',
        description:
          'General practice at Praxis Hoffmann.\nFree cancellation until Mon 11 Jan, 10:20 (Berlin time).\nBooked with Termio, a demo with fictional doctors.',
        isCancelled: false,
        sequence: 0,
      },
    });
  });

  it('gives the doctor the appointment too', async () => {
    expect(await getAppointmentCalendarEvent({ id: APPOINTMENT, user: lena })).not.toBeNull();
  });

  it('hides it from other patients and ignores unknown or malformed ids', async () => {
    expect(await getAppointmentCalendarEvent({ id: APPOINTMENT, user: mia })).toBeNull();
    expect(
      await getAppointmentCalendarEvent({
        id: '00000000-0000-4000-8000-0000000000ff',
        user: jonas,
      }),
    ).toBeNull();
    expect(await getAppointmentCalendarEvent({ id: 'not-a-uuid', user: jonas })).toBeNull();
  });
});
