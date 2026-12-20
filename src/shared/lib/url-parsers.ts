import { createParser } from 'nuqs/server';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;

/** `2027-01-12`. Kept as a string so the URL state needs no Temporal. */
export const parseAsPlainDate = createParser({
  parse: (value) => (ISO_DATE.test(value) ? value : null),
  serialize: (value: string) => value,
});

/** A UTC instant such as `2027-01-12T09:20:00Z` (a slot start). */
export const parseAsInstant = createParser({
  parse: (value) => (ISO_INSTANT.test(value) ? value : null),
  serialize: (value: string) => value,
});
