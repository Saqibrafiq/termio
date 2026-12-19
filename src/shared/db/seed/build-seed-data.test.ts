import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { buildSeedData, slugify, startOfSeedWeek } from './build-seed-data';

// Tuesday 12 January 2027, 10:05 in Berlin: the moment the design screenshots show.
const now = Temporal.Instant.from('2027-01-12T09:05:00Z');

function overlaps(
  first: { start: Temporal.Instant; end: Temporal.Instant },
  second: { start: Temporal.Instant; end: Temporal.Instant },
) {
  return (
    Temporal.Instant.compare(first.start, second.end) < 0 &&
    Temporal.Instant.compare(second.start, first.end) < 0
  );
}

describe('buildSeedData', () => {
  const data = buildSeedData({ now });

  it('returns the same rows for the same moment', () => {
    expect(JSON.stringify(buildSeedData({ now }))).toBe(JSON.stringify(data));
  });

  it('creates 11 specialties and 36 doctors with unique slugs', () => {
    expect(data.specialties).toHaveLength(11);
    expect(data.doctors).toHaveLength(36);
    expect(new Set(data.doctors.map((doctor) => doctor.slug)).size).toBe(36);
  });

  it('spreads doctors across Erlangen, Nuremberg and Munich', () => {
    const cities = new Set(data.doctors.map((doctor) => doctor.city));
    expect(cities).toEqual(new Set(['Erlangen', 'Nuremberg', 'Munich']));
  });

  it('gives every specialty at least two doctors', () => {
    const sparseSpecialties = data.specialties.filter(
      (specialty) =>
        data.doctors.filter((doctor) => doctor.specialtyId === specialty.id).length < 2,
    );
    expect(sparseSpecialties.map((specialty) => specialty.slug)).toEqual([]);
  });

  it('links the demo doctor account to Dr. Lena Hoffmann', () => {
    const lena = data.doctors.find((doctor) => doctor.slug === 'lena-hoffmann');
    const account = data.users.find((candidate) => candidate.id === lena?.userId);
    expect(account).toMatchObject({ role: 'doctor', name: 'Dr. Lena Hoffmann' });
  });

  it('uses only reserved example email addresses', () => {
    for (const account of data.users) {
      expect(account.email).toMatch(/@demo\.termio\.invalid$/);
    }
  });

  it('gives every doctor at least one weekly rule with valid times', () => {
    const doctorsWithoutRules = data.doctors.filter(
      (doctor) => !data.availabilityRules.some((rule) => rule.doctorId === doctor.id),
    );
    expect(doctorsWithoutRules.map((doctor) => doctor.slug)).toEqual([]);
    const invalidRules = data.availabilityRules.filter(
      (rule) => rule.weekday < 1 || rule.weekday > 7 || rule.endLocal <= rule.startLocal,
    );
    expect(invalidRules).toEqual([]);
  });

  it('never books two overlapping appointments for the same patient', () => {
    const booked = data.appointments.filter((appointment) => appointment.status === 'booked');
    const clashes = booked.flatMap((first, index) =>
      booked
        .slice(index + 1)
        .filter(
          (second) => second.patientId === first.patientId && overlaps(first.period, second.period),
        ),
    );
    expect(clashes).toEqual([]);
  });

  it('fills the demo doctor’s current and next week', () => {
    const weekStart = startOfSeedWeek(now);
    expect(weekStart.toString()).toBe('2027-01-11');
    expect(data.appointments.length).toBeGreaterThan(60);
  });

  it('marks appointments that already ended as completed', () => {
    for (const appointment of data.appointments) {
      const hasEnded = Temporal.Instant.compare(appointment.period.end, now) <= 0;
      expect(appointment.status).toBe(hasEnded ? 'completed' : 'booked');
    }
  });

  it('keeps visit reasons within 140 characters', () => {
    for (const appointment of data.appointments) {
      expect((appointment.reason ?? '').length).toBeLessThanOrEqual(140);
    }
  });
});

describe('slugify', () => {
  it('transliterates German and Turkish letters', () => {
    expect(slugify('Mehmet Yıldız')).toBe('mehmet-yildiz');
    expect(slugify('Clara Weiß')).toBe('clara-weiss');
    expect(slugify('Can Özdemir')).toBe('can-oezdemir');
    expect(slugify('Agnieszka Wójcik')).toBe('agnieszka-wojcik');
  });
});
