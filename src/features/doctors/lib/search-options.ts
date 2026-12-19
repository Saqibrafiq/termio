/** Choices offered by the search filters. Values match what the database stores. */

export const LANGUAGES = [
  { code: 'de', label: 'German' },
  { code: 'en', label: 'English' },
  { code: 'tr', label: 'Turkish' },
  { code: 'ar', label: 'Arabic' },
  { code: 'ru', label: 'Russian' },
  { code: 'pl', label: 'Polish' },
  { code: 'uk', label: 'Ukrainian' },
  { code: 'fr', label: 'French' },
] as const;
export type LanguageCode = (typeof LANGUAGES)[number]['code'];
export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code);

export const INSURANCE_TYPES = [
  { value: 'statutory', label: 'Statutory' },
  { value: 'private', label: 'Private' },
] as const;
export type InsuranceType = (typeof INSURANCE_TYPES)[number]['value'];
export const INSURANCE_VALUES = INSURANCE_TYPES.map((insurance) => insurance.value);

export const CITIES = ['Erlangen', 'Nuremberg', 'Munich'] as const;
export type City = (typeof CITIES)[number];

export const SORT_ORDERS = ['next', 'name'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

/** Doctors per "page"; "Load more" shows the next 12. */
export const DOCTORS_PER_PAGE = 12;

/** All demo practices are in Bavaria: dates in filters and on cards are Berlin dates. */
export const SEARCH_TIME_ZONE = 'Europe/Berlin';

export function getLanguageLabel(code: string): string {
  return LANGUAGES.find((language) => language.code === code)?.label ?? code.toUpperCase();
}

export function getInsuranceLabel(value: string): string {
  return INSURANCE_TYPES.find((insurance) => insurance.value === value)?.label ?? value;
}
