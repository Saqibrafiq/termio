import 'server-only';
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
