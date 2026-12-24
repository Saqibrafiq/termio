import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { and, arrayContains, arrayOverlaps, asc, eq, ilike, or, type SQL } from 'drizzle-orm';
import { getDatabase } from '@/shared/db/client';
import { doctors, specialties } from '@/shared/db/schema';
import type { DoctorSummary } from '../lib/rank-doctors';
import type { DoctorSearch } from '../lib/search-params';

export type Specialty = { slug: string; name: string };

/** All specialties, alphabetically. */
export async function listSpecialties(): Promise<Specialty[]> {
  return getDatabase()
    .select({ slug: specialties.slug, name: specialties.name })
    .from(specialties)
    .orderBy(asc(specialties.name));
}

/** Escapes `%`, `_` and `\` so user text is matched literally by ILIKE. */
function toContainsPattern(text: string): string {
  return `%${text.replaceAll(/[\\%_]/g, (character) => `\\${character}`)}%`;
}

type DoctorFilters = Pick<DoctorSearch, 'query' | 'specialty' | 'language' | 'insurance' | 'city'>;

/**
 * Doctors matching the search filters that live in the database (free text, specialty,
 * languages, insurance, city). Availability filters and ordering happen afterwards, because
 * free slots are computed, not stored. A doctor matches the language filter when they speak
 * any of the chosen languages.
 */
export async function listDoctors(filters: DoctorFilters): Promise<DoctorSummary[]> {
  const conditions: SQL[] = [];
  const text = filters.query.trim();
  if (text !== '') {
    const pattern = toContainsPattern(text);
    const matchesText = or(ilike(doctors.displayName, pattern), ilike(specialties.name, pattern));
    if (matchesText) conditions.push(matchesText);
  }
  if (filters.specialty !== null) conditions.push(eq(specialties.slug, filters.specialty));
  if (filters.language.length > 0) {
    conditions.push(arrayOverlaps(doctors.languages, filters.language));
  }
  if (filters.insurance !== null) {
    conditions.push(arrayContains(doctors.insurance, [filters.insurance]));
  }
  if (filters.city !== null) conditions.push(eq(doctors.city, filters.city));

  const rows = await getDatabase()
    .select({
      id: doctors.id,
      slug: doctors.slug,
      displayName: doctors.displayName,
      specialtySlug: specialties.slug,
      specialtyName: specialties.name,
      address: doctors.address,
      city: doctors.city,
      languages: doctors.languages,
      insurance: doctors.insurance,
      timeZone: doctors.timezone,
    })
    .from(doctors)
    .innerJoin(specialties, eq(doctors.specialtyId, specialties.id))
    .where(and(...conditions));

  return rows.map(({ specialtySlug, specialtyName, address, ...doctor }) => ({
    ...doctor,
    specialty: { slug: specialtySlug, name: specialtyName },
    // "Hauptstraße 41, 91054 Erlangen" → "Hauptstraße 41"; the card adds the city.
    street: address.split(',')[0]?.trim() ?? address,
  }));
}

/** Every doctor's slug, for prerendering the profiles at build time. */
export async function listDoctorSlugs(): Promise<string[]> {
  const rows = await getDatabase()
    .select({ slug: doctors.slug })
    .from(doctors)
    .orderBy(asc(doctors.slug));
  return rows.map((row) => row.slug);
}

/** Everything the profile page shows about a doctor. */
export type DoctorProfile = {
  id: string;
  slug: string;
  displayName: string;
  specialty: Specialty;
  bio: string;
  languages: string[];
  city: string;
  address: string;
  insurance: string[];
  slotMinutes: number;
  timeZone: string;
  practiceName: string;
  accessNote: string | null;
  focusTags: string[];
  isAcceptingNewPatients: boolean;
};

/**
 * A doctor's profile, cached until the doctor changes it (tag `doctor:<id>`). Null when no
 * doctor has the slug.
 */
export async function getDoctorBySlug(slug: string): Promise<DoctorProfile | null> {
  'use cache';
  const [row] = await getDatabase()
    .select({
      id: doctors.id,
      slug: doctors.slug,
      displayName: doctors.displayName,
      specialtySlug: specialties.slug,
      specialtyName: specialties.name,
      bio: doctors.bio,
      languages: doctors.languages,
      city: doctors.city,
      address: doctors.address,
      insurance: doctors.insurance,
      slotMinutes: doctors.slotMinutes,
      timeZone: doctors.timezone,
      practiceName: doctors.practiceName,
      accessNote: doctors.accessNote,
      focusTags: doctors.focusTags,
      isAcceptingNewPatients: doctors.acceptingNewPatients,
    })
    .from(doctors)
    .innerJoin(specialties, eq(doctors.specialtyId, specialties.id))
    .where(eq(doctors.slug, slug));
  if (!row) {
    cacheLife('minutes');
    return null;
  }
  cacheTag(`doctor:${row.id}`);
  const { specialtySlug, specialtyName, ...doctor } = row;
  return { ...doctor, specialty: { slug: specialtySlug, name: specialtyName } };
}
