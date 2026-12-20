import { io } from 'next/cache';
import { Temporal } from 'temporal-polyfill';
import { getDateRange, SEARCH_TIME_ZONE, SearchBar } from '@/features/doctors';
import { listSpecialties } from '@/features/doctors/server';
import { Skeleton } from '@/shared/ui/skeleton';

/** The hero search with the calendar's date range and the specialty list for the phone filters. */
export async function DoctorSearchBar() {
  // The calendar starts today: never prerender past this point.
  await io();
  const dateRange = getDateRange(Temporal.Now.instant(), SEARCH_TIME_ZONE);
  const specialties = await listSpecialties();
  return <SearchBar dateRange={dateRange} specialties={specialties} />;
}

/** Same height as the search bar (and the phone filter pills), so nothing moves when it loads. */
export function DoctorSearchBarSkeleton() {
  return (
    <div aria-hidden className="grid gap-4">
      <div className="h-14 rounded-full bg-surface-raised shadow-raised md:h-18" />
      <div className="flex gap-2 md:hidden">
        {[112, 128, 128].map((width) => (
          <Skeleton key={width} className="h-11 rounded-full bg-on-hero/10" style={{ width }} />
        ))}
      </div>
    </div>
  );
}
