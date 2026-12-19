import { Temporal } from 'temporal-polyfill';
import type {
  appointments,
  availabilityRules,
  doctors,
  specialties,
  timeOffPeriods,
  user,
} from '../schema';
import { createRandom } from './random';
import {
  ACCESS_NOTES,
  CITY_AREA_CODES,
  DEMO_DOCTOR_BIO,
  DEMO_DOCTOR_HOURS,
  DOCTOR_PROFILES,
  FOCUS_TAGS,
  HOURS_TEMPLATES,
  SEED_PATIENT_NAMES,
  SPECIALTIES,
  TIME_OFF_REASONS,
  VISIT_REASONS,
  type DoctorProfile,
  type WeeklyHours,
} from './seed-content';

export const SEED = 20_270_112;
export const SEED_TIME_ZONE = 'Europe/Berlin';
export const DEMO_DOCTOR_USER_ID = 'demo-doctor-lena-hoffmann';
export const DEMO_DOCTOR_EMAIL = 'lena.hoffmann@demo.termio.invalid';
/** Rules start well in the past so they apply to any "now". */
const RULES_VALID_FROM = '2026-01-01';
/** Share of the demo doctor's slots that are booked. */
const DEMO_DOCTOR_BOOKED_SHARE = 0.75;

export type SeedData = {
  specialties: (typeof specialties.$inferInsert)[];
  users: (typeof user.$inferInsert)[];
  doctors: (typeof doctors.$inferInsert)[];
  availabilityRules: (typeof availabilityRules.$inferInsert)[];
  timeOffPeriods: (typeof timeOffPeriods.$inferInsert)[];
  appointments: (typeof appointments.$inferInsert)[];
};

const TRANSLITERATIONS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', ı: 'i' };

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[äöüßı]/g, (character) => TRANSLITERATIONS[character] ?? character)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function emailFor(name: string): string {
  return `${slugify(name).replace(/-/g, '.')}@demo.termio.invalid`;
}

/** Monday of the ISO week that contains `now`, in the seed time zone. */
export function startOfSeedWeek(now: Temporal.Instant): Temporal.PlainDate {
  const today = now.toZonedDateTimeISO(SEED_TIME_ZONE).toPlainDate();
  return today.subtract({ days: today.dayOfWeek - 1 });
}

function toInstant(date: Temporal.PlainDate, time: string): Temporal.Instant {
  return date
    .toPlainDateTime(Temporal.PlainTime.from(time))
    .toZonedDateTime(SEED_TIME_ZONE)
    .toInstant();
}

function rulesFor(doctorId: string, hours: WeeklyHours) {
  return hours.flatMap((ranges, dayIndex) =>
    ranges.map(([startLocal, endLocal]) => ({
      doctorId,
      weekday: dayIndex + 1,
      startLocal,
      endLocal,
      validFrom: RULES_VALID_FROM,
      validUntil: null,
    })),
  );
}

function bioFor(profile: DoctorProfile, specialtyName: string): string {
  const languageCount = profile.languages.length;
  const speaks = languageCount > 1 ? ` Consultations in ${languageCount} languages.` : '';
  return `Dr. ${profile.firstName} ${profile.lastName} runs a ${specialtyName.toLowerCase()} practice in ${profile.city}.${speaks} This is a fictional doctor in the Termio demo.`;
}

/**
 * Builds the whole demo dataset. Pure and deterministic: the same `now` always gives the
 * same rows. Time-dependent rows (the demo doctor's appointments, time off) are placed
 * relative to the week that contains `now`.
 */
export function buildSeedData({ now }: { now: Temporal.Instant }): SeedData {
  const random = createRandom(SEED);

  const specialtyRows = SPECIALTIES.map((specialty) => ({ id: random.uuid(), ...specialty }));
  const specialtyBySlug = new Map(specialtyRows.map((row) => [row.slug, row]));

  const users: SeedData['users'] = [
    {
      id: DEMO_DOCTOR_USER_ID,
      name: 'Dr. Lena Hoffmann',
      email: DEMO_DOCTOR_EMAIL,
      emailVerified: true,
      role: 'doctor',
      isDemo: true,
    },
  ];

  const doctorRows: SeedData['doctors'] = [];
  const ruleRows: SeedData['availabilityRules'] = [];
  const timeOffRows: SeedData['timeOffPeriods'] = [];
  const weekStart = startOfSeedWeek(now);

  DOCTOR_PROFILES.forEach((profile, index) => {
    const specialty = specialtyBySlug.get(profile.specialty);
    if (!specialty) throw new Error(`Unknown specialty ${profile.specialty}`);
    const isDemoDoctor = index === 0;
    const id = random.uuid();
    const displayName = `Dr. ${profile.firstName} ${profile.lastName}`;
    const slug = slugify(`${profile.firstName} ${profile.lastName}`);
    const slotMinutes = isDemoDoctor
      ? 20
      : profile.specialty === 'psychotherapy'
        ? 50
        : random.pick([15, 20, 20, 30]);

    doctorRows.push({
      id,
      userId: isDemoDoctor ? DEMO_DOCTOR_USER_ID : null,
      slug,
      displayName,
      specialtyId: specialty.id,
      bio: isDemoDoctor ? DEMO_DOCTOR_BIO : bioFor(profile, specialty.name),
      languages: profile.languages,
      city: profile.city,
      address: `${profile.street}, ${profile.postalCode} ${profile.city}`,
      insurance: profile.insurance,
      slotMinutes,
      timezone: SEED_TIME_ZONE,
      avatarSeed: slug,
      practiceName: `Praxis ${profile.lastName}`,
      practicePhone: `${CITY_AREA_CODES[profile.city]} 0000 ${String(index + 1).padStart(2, '0')}`,
      accessNote: isDemoDoctor
        ? '2nd floor, lift available · 4 min walk from Erlangen Hbf'
        : random.pick(ACCESS_NOTES),
      focusTags: FOCUS_TAGS[profile.specialty],
      acceptingNewPatients: isDemoDoctor || random.next() > 0.15,
    });

    ruleRows.push(...rulesFor(id, isDemoDoctor ? DEMO_DOCTOR_HOURS : random.pick(HOURS_TEMPLATES)));

    // A few doctors are away for part of next week.
    if (!isDemoDoctor && index % 7 === 3) {
      const firstDay = weekStart.add({ days: 7 + random.integer(3) });
      timeOffRows.push({
        doctorId: id,
        period: {
          start: toInstant(firstDay, '00:00'),
          end: toInstant(firstDay.add({ days: 2 + random.integer(2) }), '00:00'),
        },
        reason: random.pick(TIME_OFF_REASONS),
      });
    }
  });

  const patients = SEED_PATIENT_NAMES.map((name) => ({
    id: `seed-patient-${slugify(name)}`,
    name,
    email: emailFor(name),
    emailVerified: false,
    role: 'patient' as const,
    isDemo: false,
  }));
  users.push(...patients);

  const demoDoctor = doctorRows[0];
  if (!demoDoctor?.id) throw new Error('The demo doctor must be the first profile');
  const appointmentRows = buildDemoDoctorAppointments({
    doctorId: demoDoctor.id,
    patientIds: patients.map((patient) => patient.id),
    weekStart,
    now,
    random,
  });

  return {
    specialties: specialtyRows,
    users,
    doctors: doctorRows,
    availabilityRules: ruleRows,
    timeOffPeriods: timeOffRows,
    appointments: appointmentRows,
  };
}

/** Fills this week and next week of the demo doctor's calendar. */
function buildDemoDoctorAppointments({
  doctorId,
  patientIds,
  weekStart,
  now,
  random,
}: {
  doctorId: string;
  patientIds: string[];
  weekStart: Temporal.PlainDate;
  now: Temporal.Instant;
  random: ReturnType<typeof createRandom>;
}): SeedData['appointments'] {
  const rows: SeedData['appointments'] = [];
  const slotMinutes = 20;

  for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
    const date = weekStart.add({ days: dayOffset });
    const ranges = DEMO_DOCTOR_HOURS[date.dayOfWeek - 1] ?? [];
    for (const [rangeStart, rangeEnd] of ranges) {
      const end = toInstant(date, rangeEnd);
      for (
        let start = toInstant(date, rangeStart);
        Temporal.Instant.compare(start.add({ minutes: slotMinutes }), end) <= 0;
        start = start.add({ minutes: slotMinutes })
      ) {
        if (random.next() >= DEMO_DOCTOR_BOOKED_SHARE) continue;
        const slotEnd = start.add({ minutes: slotMinutes });
        const isPast = Temporal.Instant.compare(slotEnd, now) <= 0;
        rows.push({
          doctorId,
          patientId: random.pick(patientIds),
          period: { start, end: slotEnd },
          status: isPast ? 'completed' : 'booked',
          reason: random.next() < 0.7 ? random.pick(VISIT_REASONS) : null,
        });
      }
    }
  }
  return rows;
}
