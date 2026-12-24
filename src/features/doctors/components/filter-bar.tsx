'use client';

import { lazy, Suspense, useState } from 'react';
import { DESKTOP_QUERY, useMediaQuery } from '@/shared/lib/use-media-query';
import { Button } from '@/shared/ui/button';
import { Switch } from '@/shared/ui/switch';
import { CLEARED_FILTERS, useDoctorSearch } from '../hooks/use-doctor-search';
import type { DateRange } from '../lib/date-label';
import { countActiveFilters } from '../lib/search-params';
import { describeFilters, getPillProps, type FilterName } from './filter-pill';

const FilterMenus = lazy(() => import('./filter-menus'));

const FILTER_NAMES: readonly FilterName[] = ['language', 'insurance', 'city', 'date'];

/**
 * Desktop filters under the results heading. Each change applies at once and is undoable with
 * Back. Phones use the filter sheet and never load the menus.
 */
export function FilterBar({ dateRange }: { dateRange: DateRange }) {
  const { search, updateSearch } = useDoctorSearch();
  const [requestedFilter, setRequestedFilter] = useState<FilterName | null>(null);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const filters = describeFilters(search, dateRange);
  const placeholders = FILTER_NAMES.map((name) => (
    <button
      key={name}
      type="button"
      aria-haspopup={name === 'date' ? 'dialog' : 'menu'}
      onClick={() => setRequestedFilter(name)}
      {...getPillProps(filters[name])}
    />
  ));

  return (
    <div className="flex flex-wrap items-center gap-2 max-md:hidden">
      {isDesktop ? (
        <Suspense fallback={placeholders}>
          <FilterMenus dateRange={dateRange} openOnLoad={requestedFilter} />
        </Suspense>
      ) : (
        placeholders
      )}

      <div className="ml-auto flex items-center gap-4">
        <Switch
          label="Available this week"
          checked={search.thisWeek}
          onCheckedChange={(isChecked) => updateSearch({ thisWeek: isChecked })}
        />
        <Button
          variant="ghost"
          size="sm"
          disabled={countActiveFilters(search) === 0}
          onClick={() => updateSearch(CLEARED_FILTERS)}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
