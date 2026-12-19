'use client';

import { useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { doctorSearchParsers, type DoctorSearch } from '../lib/search-params';

/** Filters cleared by "Reset" (sort is a preference, not a filter, so it stays). */
export const CLEARED_FILTERS = {
  query: '',
  specialty: null,
  language: [],
  insurance: null,
  city: null,
  date: null,
  thisWeek: false,
} satisfies Partial<DoctorSearch>;

/**
 * The doctor search in the URL, for client controls. Every change re-renders the results on
 * the server, goes into history (so Back undoes it) and starts again at page 1.
 */
export function useDoctorSearch() {
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useQueryStates(doctorSearchParsers, {
    shallow: false,
    history: 'push',
    scroll: false,
    clearOnDefault: true,
    startTransition,
  });

  function updateSearch(changes: Partial<DoctorSearch>) {
    void setSearch({ ...changes, page: null });
  }

  return { search, updateSearch, isPending };
}
