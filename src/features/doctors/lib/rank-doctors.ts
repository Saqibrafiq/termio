import { Temporal } from 'temporal-polyfill';
import { DOCTORS_PER_PAGE, type SortOrder } from './search-options';

/** What a search card shows about a doctor, before availability. */
export type DoctorSummary = {
  id: string;
  slug: string;
  displayName: string;
  specialty: { slug: string; name: string };
  /** Street and house number, e.g. "Hauptstraße 41". */
  street: string;
  city: string;
  languages: string[];
  insurance: string[];
  timeZone: string;
};

/** A doctor's first day with free slots (ISO date in the doctor's zone) and that day's slots. */
export type NextFreeDay = {
  date: string;
  slots: ReadonlyArray<{ start: Temporal.Instant }>;
};

export type DoctorSearchResult = DoctorSummary & { nextFreeDay: NextFreeDay | null };

const collator = new Intl.Collator('de', { sensitivity: 'base' });

/** "Dr. Lena Hoffmann" → "Hoffmann Lena": family name first, titles ignored. */
function getSortName(displayName: string): string {
  const words = displayName.replace(/^(?:(?:Dr|Prof)\.\s+)+/, '').split(/\s+/);
  const familyName = words.pop() ?? '';
  return [familyName, ...words].join(' ');
}

function compareByName(first: DoctorSummary, second: DoctorSummary): number {
  return collator.compare(getSortName(first.displayName), getSortName(second.displayName));
}

function compareByNextFree(first: DoctorSearchResult, second: DoctorSearchResult): number {
  const firstStart = first.nextFreeDay?.slots[0]?.start;
  const secondStart = second.nextFreeDay?.slots[0]?.start;
  if (firstStart && secondStart) {
    return Temporal.Instant.compare(firstStart, secondStart) || compareByName(first, second);
  }
  // Doctors with nothing free go last.
  if (firstStart) return -1;
  if (secondStart) return 1;
  return compareByName(first, second);
}

/**
 * Joins doctors with their next free day, drops doctors without one when the search asks
 * for availability, sorts, and keeps the first `page` pages.
 */
export function rankDoctors({
  doctors,
  nextFreeDays,
  sort,
  requireFreeSlot,
  page,
}: {
  doctors: readonly DoctorSummary[];
  nextFreeDays: ReadonlyMap<string, NextFreeDay>;
  sort: SortOrder;
  requireFreeSlot: boolean;
  page: number;
}): { results: DoctorSearchResult[]; total: number } {
  const matching = doctors
    .map((doctor) => ({ ...doctor, nextFreeDay: nextFreeDays.get(doctor.id) ?? null }))
    .filter((doctor) => !requireFreeSlot || doctor.nextFreeDay !== null)
    .toSorted(sort === 'name' ? compareByName : compareByNextFree);
  const visibleCount = Math.max(1, Math.floor(page)) * DOCTORS_PER_PAGE;
  return { results: matching.slice(0, visibleCount), total: matching.length };
}
