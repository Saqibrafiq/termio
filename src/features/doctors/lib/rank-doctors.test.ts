import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { rankDoctors, type DoctorSummary, type NextFreeDay } from './rank-doctors';

function createDoctor(id: string, displayName: string): DoctorSummary {
  return {
    id,
    slug: id,
    displayName,
    specialty: { slug: 'general-practice', name: 'General practice' },
    street: 'Hauptstraße 1',
    city: 'Erlangen',
    languages: ['de'],
    insurance: ['statutory'],
    timeZone: 'Europe/Berlin',
  };
}

function freeAt(isoInstant: string): NextFreeDay {
  return { date: isoInstant.slice(0, 10), slots: [{ start: Temporal.Instant.from(isoInstant) }] };
}

const doctors = [
  createDoctor('weber', 'Dr. Jonas Weber'),
  createDoctor('aydin', 'Prof. Dr. Elif Aydın'),
  createDoctor('becker', 'Dr. Lukas Becker'),
  createDoctor('zimmer', 'Dr. Clara Zimmer'),
];
const nextFreeDays = new Map([
  ['weber', freeAt('2027-01-12T09:00:00Z')],
  ['becker', freeAt('2027-01-12T08:00:00Z')],
  ['zimmer', freeAt('2027-01-12T08:00:00Z')],
]);

function rankedIds(options: Partial<Parameters<typeof rankDoctors>[0]>) {
  return rankDoctors({
    doctors,
    nextFreeDays,
    sort: 'next',
    requireFreeSlot: false,
    page: 1,
    ...options,
  }).results.map((doctor) => doctor.id);
}

describe('rankDoctors', () => {
  it('sorts by the soonest free slot, then by name, with fully booked doctors last', () => {
    expect(rankedIds({})).toEqual(['becker', 'zimmer', 'weber', 'aydin']);
  });

  it('sorts by family name, ignoring titles', () => {
    expect(rankedIds({ sort: 'name' })).toEqual(['aydin', 'becker', 'weber', 'zimmer']);
  });

  it('drops doctors without a free slot when the search asks for availability', () => {
    const { results, total } = rankDoctors({
      doctors,
      nextFreeDays,
      sort: 'next',
      requireFreeSlot: true,
      page: 1,
    });
    expect(results.map((doctor) => doctor.id)).not.toContain('aydin');
    expect(total).toBe(3);
  });

  it('shows 12 doctors per page and counts all matches', () => {
    const many = Array.from({ length: 30 }, (_, index) =>
      createDoctor(`d${index}`, `Dr. A ${index}`),
    );
    const ranked = (page: number) =>
      rankDoctors({ doctors: many, nextFreeDays, sort: 'name', requireFreeSlot: false, page });
    expect(ranked(1).results).toHaveLength(12);
    expect(ranked(2).results).toHaveLength(24);
    expect(ranked(3).results).toHaveLength(30);
    expect(ranked(0).results).toHaveLength(12);
    expect(ranked(1).total).toBe(30);
  });
});
