import { SearchX } from 'lucide-react';
import { buttonVariants } from '@/shared/ui/button';
import { countActiveFilters, getDoctorSearchHref, type DoctorSearch } from '../lib/search-params';
import { WidenSearchLink } from './widen-search-link';

/** Filters that usually exclude the most doctors come first. */
function getFilterRemovals(search: DoctorSearch) {
  const removals: Array<{ label: string; changes: Partial<DoctorSearch> }> = [];
  if (search.date !== null) removals.push({ label: 'Any date', changes: { date: null } });
  if (search.thisWeek) removals.push({ label: 'Any week', changes: { thisWeek: false } });
  if (search.specialty !== null) {
    removals.push({ label: 'All specialties', changes: { specialty: null } });
  }
  if (search.language.length > 0)
    removals.push({ label: 'Any language', changes: { language: [] } });
  if (search.city !== null) removals.push({ label: 'All cities', changes: { city: null } });
  if (search.insurance !== null) {
    removals.push({ label: 'Any insurance', changes: { insurance: null } });
  }
  if (search.query !== '') {
    removals.push({ label: `Remove “${search.query}”`, changes: { query: '' } });
  }
  return removals;
}

/** Empty result: says so and offers one-click ways to widen the search. */
export function NoDoctorsFound({ search }: { search: DoctorSearch }) {
  const removals = getFilterRemovals(search).slice(0, 2);
  const hasFilters = countActiveFilters(search) > 0;
  return (
    <div className="grid justify-items-center gap-4 rounded-lg border border-dashed border-border px-6 py-14 text-center">
      <span className="grid size-20 place-items-center rounded-lg bg-brand-50 text-brand-700">
        <SearchX aria-hidden strokeWidth={1.75} className="size-8" />
      </span>
      <h2 className="font-display text-2xl text-fg">No doctors match these filters</h2>
      <p className="max-w-md text-muted-fg">
        {hasFilters
          ? 'Try a wider search: remove a filter below and the results update straight away.'
          : 'There are no doctors to show right now. Please try again later.'}
      </p>
      {hasFilters && (
        <div className="flex flex-wrap justify-center gap-3">
          {removals.map((removal) => (
            <WidenSearchLink
              key={removal.label}
              href={getDoctorSearchHref(search, removal.changes)}
              className={buttonVariants({ variant: 'secondary' })}
            >
              {removal.label}
            </WidenSearchLink>
          ))}
          <WidenSearchLink href="/doctors" className={buttonVariants({ variant: 'primary' })}>
            Clear all filters
          </WidenSearchLink>
        </div>
      )}
    </div>
  );
}
