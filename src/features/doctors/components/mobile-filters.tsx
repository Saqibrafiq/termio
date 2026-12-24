'use client';

import { CalendarDays, MapPin, SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import type { Specialty } from '../api/queries';
import { useDoctorSearch } from '../hooks/use-doctor-search';
import { getDateLabel, type DateRange } from '../lib/date-label';
import { countActiveFilters } from '../lib/search-params';

const loadSheet = () => import('./mobile-filters-sheet');
const MobileFiltersSheet = lazy(loadSheet);

function HeroPill({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onPointerDown={() => void loadSheet()}
      onClick={onClick}
      className={cn(
        'inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-on-hero/10 px-4 text-sm font-medium text-on-hero',
        'transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-on-hero/20',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-hero',
        '[&_svg]:size-4.5 [&_svg]:shrink-0',
      )}
    >
      {children}
    </button>
  );
}

/**
 * Phone filters: pills in the hero open one sheet with every filter. The sheet's
 * code loads on the first tap.
 */
export function MobileFilters({
  dateRange,
  specialties,
}: {
  dateRange: DateRange;
  specialties: readonly Specialty[];
}) {
  const { search } = useDoctorSearch();
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const activeCount = countActiveFilters({ ...search, query: '' });

  function openSheet() {
    setHasOpened(true);
    setIsOpen(true);
  }

  const whenLabel = search.date
    ? getDateLabel(search.date, dateRange)
    : search.thisWeek
      ? 'This week'
      : 'Any date';

  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 md:hidden">
      {/* Named from its content ("Filters 2 active"), so the name contains the visible text. */}
      <HeroPill onClick={openSheet}>
        <SlidersHorizontal aria-hidden strokeWidth={1.75} />
        Filters
        {activeCount > 0 && (
          <>
            {' '}
            <span className="grid size-6 place-items-center rounded-full bg-accent-400 text-xs text-fg">
              {activeCount}
            </span>
            <span className="sr-only"> active</span>
          </>
        )}
      </HeroPill>
      <HeroPill onClick={openSheet}>
        <MapPin aria-hidden strokeWidth={1.75} />
        {search.city ?? 'All cities'}
      </HeroPill>
      <HeroPill onClick={openSheet}>
        <CalendarDays aria-hidden strokeWidth={1.75} />
        {whenLabel}
      </HeroPill>

      {hasOpened && (
        <Suspense>
          <MobileFiltersSheet
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            dateRange={dateRange}
            specialties={specialties}
          />
        </Suspense>
      )}
    </div>
  );
}
