import { io } from 'next/cache';
import Link from 'next/link';
import type { SearchParams } from 'nuqs/server';
import { Suspense, type CSSProperties } from 'react';
import { Temporal } from 'temporal-polyfill';
import { findNextAvailableDays } from '@/features/availability/server';
import {
  DoctorCard,
  DoctorResultsSkeleton,
  FilterBar,
  getDoctorSearchHref,
  getSearchWindow,
  getDateRange,
  loadDoctorSearch,
  NoDoctorsFound,
  rankDoctors,
  RememberSearch,
  SEARCH_TIME_ZONE,
  serializeDoctorSearch,
  SortControl,
  type DoctorSearch,
} from '@/features/doctors';
import { listDoctors } from '@/features/doctors/server';
import { buttonVariants } from '@/shared/ui/button';
import { LiveAnnouncement } from '@/shared/ui/live-announcer';
import { EntranceEnd } from '@/shared/ui/motion/entrance-end';

function countDoctors(count: number): string {
  return `${count} ${count === 1 ? 'doctor' : 'doctors'}`;
}

/** Joins the doctor list with computed availability, then ranks and pages it. */
async function RankedDoctors({ search }: { search: DoctorSearch }) {
  // Free slots depend on the current time: never prerender past this point.
  await io();
  const now = Temporal.Now.instant();
  const within = getSearchWindow({
    date: search.date,
    thisWeek: search.thisWeek,
    now,
    timeZone: SEARCH_TIME_ZONE,
  });
  const doctors = await listDoctors(search);
  const nextFreeDays = await findNextAvailableDays({
    doctorIds: doctors.map((doctor) => doctor.id),
    now,
    within: within ?? undefined,
  });
  const { results, total } = rankDoctors({
    doctors,
    nextFreeDays,
    sort: search.sort,
    requireFreeSlot: within !== null,
    page: search.page,
  });

  return (
    <section aria-labelledby="results-heading" className="grid gap-6">
      <EntranceEnd />
      <LiveAnnouncement message={`${countDoctors(total)} found`} />
      <div className="flex items-end justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <h2 id="results-heading" className="font-display text-3xl text-fg">
            {countDoctors(total)}
          </h2>
          <p className="text-sm text-muted-fg">
            {search.sort === 'name' ? 'Sorted by family name' : 'Soonest appointment first'}
          </p>
        </div>
        {total > 0 && <SortControl />}
      </div>

      {total === 0 ? (
        <NoDoctorsFound search={search} />
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((doctor, index) => (
            <li
              key={doctor.id}
              className="animate-enter"
              style={{ '--stagger-index': Math.min(index, 7) } as CSSProperties}
            >
              <DoctorCard doctor={doctor} />
            </li>
          ))}
        </ul>
      )}

      {total > 0 && (
        <div className="grid justify-items-center gap-3 pt-6">
          <p className="text-sm text-muted-fg">
            Showing {results.length} of {countDoctors(total)}
          </p>
          <div aria-hidden className="h-1 w-56 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full origin-left rounded-full bg-brand-600"
              style={{ transform: `scaleX(${results.length / total})` }}
            />
          </div>
          {results.length < total && (
            <Link
              href={getDoctorSearchHref(search, { page: search.page + 1 })}
              scroll={false}
              className={buttonVariants({ variant: 'secondary', size: 'lg' })}
            >
              Load more doctors
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Reads the search from the URL. A new filter remounts the inner boundary, so the skeleton
 * shows while the new results load; "Load more" keeps the current cards on screen instead.
 * The filter bar stays outside that boundary, so an open filter menu survives each change.
 */
export async function DoctorSearchResults({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = loadDoctorSearch(await searchParams);
  await io();
  const dateRange = getDateRange(Temporal.Now.instant(), SEARCH_TIME_ZONE);
  return (
    <div className="grid gap-8">
      <RememberSearch />
      <FilterBar dateRange={dateRange} />
      <Suspense
        key={serializeDoctorSearch({ ...search, page: 1 })}
        fallback={<DoctorResultsSkeleton />}
      >
        <RankedDoctors search={search} />
      </Suspense>
    </div>
  );
}
