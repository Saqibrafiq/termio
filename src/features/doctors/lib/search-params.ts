import {
  createLoader,
  createSerializer,
  parseAsArrayOf,
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from 'nuqs/server';
import { parseAsPlainDate } from '@/shared/lib/url-parsers';
import { CITIES, INSURANCE_VALUES, LANGUAGE_CODES, SORT_ORDERS } from './search-options';

/**
 * The doctor search lives in the URL, so results are shareable and the back button works:
 * `/doctors?specialty=dermatology&language=en,tr&date=2027-01-12`.
 */
export const doctorSearchParsers = {
  query: parseAsString.withDefault(''),
  specialty: parseAsString,
  language: parseAsArrayOf(parseAsStringLiteral(LANGUAGE_CODES)).withDefault([]),
  insurance: parseAsStringLiteral(INSURANCE_VALUES),
  city: parseAsStringLiteral(CITIES),
  date: parseAsPlainDate,
  thisWeek: parseAsBoolean.withDefault(false),
  sort: parseAsStringLiteral(SORT_ORDERS).withDefault('next'),
  page: parseAsInteger.withDefault(1),
};

export type DoctorSearch = inferParserType<typeof doctorSearchParsers>;

export const loadDoctorSearch = createLoader(doctorSearchParsers);

/** Builds `/doctors?…` links; values equal to their default are left out of the URL. */
export const serializeDoctorSearch = createSerializer(doctorSearchParsers, {
  clearOnDefault: true,
});

/** A search link with some filters changed. Any filter change starts again at page 1. */
export function getDoctorSearchHref(search: DoctorSearch, changes: Partial<DoctorSearch>): string {
  return serializeDoctorSearch('/doctors', { ...search, page: 1, ...changes });
}

/** Filters that narrow the results (sort and paging don't count). */
export function countActiveFilters(search: DoctorSearch): number {
  return [
    search.query !== '',
    search.specialty !== null,
    search.language.length > 0,
    search.insurance !== null,
    search.city !== null,
    search.date !== null,
    search.thisWeek,
  ].filter(Boolean).length;
}
