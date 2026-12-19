import { io } from 'next/cache';
import { Temporal } from 'temporal-polyfill';
import { listDateOptions, SEARCH_TIME_ZONE, SearchBar } from '@/features/doctors';
import { listSpecialties } from '@/features/doctors/server';
import { Skeleton } from '@/shared/ui/skeleton';

/** The hero search with today's date choices and the specialty list for the phone filters. */
export async function DoctorSearchBar() {
  // Date choices start today: never prerender past this point.
  await io();
  const dateOptions = listDateOptions(Temporal.Now.instant(), SEARCH_TIME_ZONE);
  const specialties = await listSpecialties();
  return <SearchBar dateOptions={dateOptions} specialties={specialties} />;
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
