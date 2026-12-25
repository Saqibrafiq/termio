'use client';

import { ChevronDown } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Switch } from '@/shared/ui/switch';
import { useLazyPopup } from '@/shared/ui/use-lazy-popup';
import { CLEARED_FILTERS, useDoctorSearch } from '../hooks/use-doctor-search';
import { getDateLabel, type DateRange } from '../lib/date-label';
import { countActiveFilters } from '../lib/search-params';
import { getLanguageLabel, INSURANCE_TYPES } from '../lib/search-options';
import type { FilterName } from './filter-popup';
import { SpokenSpace } from '@/shared/ui/spoken-space';

const loadPopup = () => import('./filter-popup');
const FilterPopup = lazy(loadPopup);

/** A filter's name and value; pressing it opens its menu or calendar. */
function FilterPill({
  name,
  label,
  value,
  isActive,
  dateRange,
}: {
  name: FilterName;
  label: string;
  value: string;
  isActive: boolean;
  dateRange: DateRange;
}) {
  const { buttonProps, hasOpened, popup } = useLazyPopup(
    name === 'date' ? 'dialog' : 'menu',
    loadPopup,
  );

  return (
    <>
      <button
        {...buttonProps}
        className={cn(
          'inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap',
          'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
          isActive
            ? 'border-brand-500 bg-brand-50 text-brand-700'
            : 'border-border bg-surface-raised text-fg hover:border-brand-500',
        )}
      >
        <span className={isActive ? undefined : 'text-muted-fg'}>{label}</span>
        <SpokenSpace />
        <span className="font-medium">{value}</span>
        <ChevronDown aria-hidden strokeWidth={2} className="size-4 text-current opacity-70" />
      </button>
      {hasOpened && (
        <Suspense>
          <FilterPopup name={name} popup={popup} dateRange={dateRange} />
        </Suspense>
      )}
    </>
  );
}

function summarizeLanguages(codes: readonly string[]): string {
  const [first] = codes;
  if (first === undefined) return 'Any';
  const label = getLanguageLabel(first);
  return codes.length === 1 ? label : `${label} +${codes.length - 1}`;
}

/** Desktop filters under the results heading. Each change applies at once and is undoable with Back. */
export function FilterBar({ dateRange }: { dateRange: DateRange }) {
  const { search, updateSearch } = useDoctorSearch();

  return (
    <div className="flex flex-wrap items-center gap-2 max-md:hidden">
      <FilterPill
        name="language"
        label="Language"
        value={summarizeLanguages(search.language)}
        isActive={search.language.length > 0}
        dateRange={dateRange}
      />
      <FilterPill
        name="insurance"
        label="Insurance"
        value={INSURANCE_TYPES.find((type) => type.value === search.insurance)?.label ?? 'Any'}
        isActive={search.insurance !== null}
        dateRange={dateRange}
      />
      <FilterPill
        name="city"
        label="City"
        value={search.city ?? 'All'}
        isActive={search.city !== null}
        dateRange={dateRange}
      />
      <FilterPill
        name="date"
        label="Date"
        value={search.date === null ? 'Any' : getDateLabel(search.date, dateRange)}
        isActive={search.date !== null}
        dateRange={dateRange}
      />

      <div className="ml-auto flex items-center gap-4">
        <Switch
          label="Available this week"
          checked={search.thisWeek}
          onCheckedChange={(isChecked) => updateSearch({ thisWeek: isChecked })}
        />
        <Button
          variant="ghost"
          size="sm"
          // Not `disabled`: the browser would drop focus from the button just pressed.
          aria-disabled={countActiveFilters(search) === 0}
          onClick={() => {
            if (countActiveFilters(search) > 0) updateSearch(CLEARED_FILTERS);
          }}
          className="aria-disabled:cursor-not-allowed aria-disabled:opacity-45"
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
