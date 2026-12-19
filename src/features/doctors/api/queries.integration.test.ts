import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { doctors, specialties } from '@/shared/db/schema';
import { createTestDatabase, resetTestDatabase } from '@/shared/db/testing/test-database';
import type { DoctorSearch } from '../lib/search-params';
import { listDoctors, listSpecialties } from './queries';

const { database, close } = createTestDatabase({ maxConnections: 2 });

const noFilters: Pick<DoctorSearch, 'query' | 'specialty' | 'language' | 'insurance' | 'city'> = {
  query: '',
  specialty: null,
  language: [],
  insurance: null,
  city: null,
};

beforeEach(async () => {
  await resetTestDatabase(database);
  const [general, dermatology] = await database
    .insert(specialties)
    .values([
      { slug: 'general-practice', name: 'General practice' },
      { slug: 'dermatology', name: 'Dermatology' },
    ])
    .returning();
  const base = {
    bio: 'Fictional doctor.',
    practicePhone: '0000 000000',
    avatarSeed: 'seed',
  };
  await database.insert(doctors).values([
    {
      ...base,
      slug: 'lena-hoffmann',
      displayName: 'Dr. Lena Hoffmann',
      practiceName: 'Praxis Hoffmann',
      specialtyId: general!.id,
      languages: ['de', 'en', 'tr'],
      city: 'Erlangen',
      address: 'Hauptstraße 41, 91054 Erlangen',
      insurance: ['statutory', 'private'],
    },
    {
      ...base,
      slug: 'sophie-brandt',
      displayName: 'Dr. Sophie Brandt',
      practiceName: 'Praxis Brandt',
      specialtyId: dermatology!.id,
      languages: ['de', 'fr'],
      city: 'Munich',
      address: 'Leopoldstraße 72, 80802 Munich',
      insurance: ['private'],
    },
  ]);
});

afterAll(async () => {
  await close();
});

async function listSlugs(filters: Partial<typeof noFilters>) {
  const found = await listDoctors({ ...noFilters, ...filters });
  return found.map((doctor) => doctor.slug).toSorted();
}

describe('listDoctors', () => {
  it('lists every doctor without filters, with street and specialty', async () => {
    const found = await listDoctors(noFilters);
    expect(found).toHaveLength(2);
    expect(found.find((doctor) => doctor.slug === 'lena-hoffmann')).toMatchObject({
      street: 'Hauptstraße 41',
      city: 'Erlangen',
      specialty: { slug: 'general-practice', name: 'General practice' },
      timeZone: 'Europe/Berlin',
    });
  });

  it('matches free text against the name and the specialty, ignoring case', async () => {
    expect(await listSlugs({ query: 'hoff' })).toEqual(['lena-hoffmann']);
    expect(await listSlugs({ query: 'DERMA' })).toEqual(['sophie-brandt']);
  });

  it('treats % and _ in free text as plain characters', async () => {
    expect(await listSlugs({ query: '%' })).toEqual([]);
    expect(await listSlugs({ query: '_' })).toEqual([]);
  });

  it('filters by specialty, city and insurance', async () => {
    expect(await listSlugs({ specialty: 'dermatology' })).toEqual(['sophie-brandt']);
    expect(await listSlugs({ city: 'Erlangen' })).toEqual(['lena-hoffmann']);
    expect(await listSlugs({ insurance: 'statutory' })).toEqual(['lena-hoffmann']);
    expect(await listSlugs({ insurance: 'private' })).toEqual(['lena-hoffmann', 'sophie-brandt']);
  });

  it('matches doctors who speak any of the chosen languages', async () => {
    expect(await listSlugs({ language: ['tr'] })).toEqual(['lena-hoffmann']);
    expect(await listSlugs({ language: ['tr', 'fr'] })).toEqual(['lena-hoffmann', 'sophie-brandt']);
    expect(await listSlugs({ language: ['uk'] })).toEqual([]);
  });

  it('combines filters', async () => {
    expect(await listSlugs({ city: 'Munich', language: ['tr'] })).toEqual([]);
  });
});

describe('listSpecialties', () => {
  it('lists specialties alphabetically', async () => {
    expect((await listSpecialties()).map((specialty) => specialty.name)).toEqual([
      'Dermatology',
      'General practice',
    ]);
  });
});
