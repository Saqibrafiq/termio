import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DoctorResultsSkeleton } from '@/features/doctors';
import { LiveAnnouncerProvider } from '@/shared/ui/live-announcer';
import { AppHero } from '../_components/app-hero';
import { DoctorSearchBar, DoctorSearchBarSkeleton } from './_components/doctor-search-bar';
import { DoctorSearchResults } from './_components/doctor-search-results';
import { SpecialtyFilter, SpecialtyFilterSkeleton } from './_components/specialty-filter';

export const metadata: Metadata = { title: 'Find a doctor' };

/**
 * Static hero; the search bar, specialty chips and results stream in and follow the URL.
 * On larger screens the search bar straddles the hero's bottom edge (half of its 72px height
 * plus the hero's 48px bottom padding hang below it).
 */
export default function DoctorSearchPage({ searchParams }: PageProps<'/doctors'>) {
  return (
    <>
      <AppHero>
        <div className="grid max-w-160 gap-5 pt-8 sm:pt-16">
          <h1 className="text-3xl leading-tight text-on-hero sm:text-4xl">
            Book a doctor who has time for you <em className="text-accent-400">this week.</em>
          </h1>
          <p className="text-lg text-on-hero/85 max-md:hidden">
            Real, bookable availability from 36 practices in Erlangen, Nuremberg and Munich. Pick a
            time and you are done in under a minute.
          </p>
        </div>
        <div className="relative z-10 mx-auto mt-8 max-w-237 md:mt-14 md:-mb-21">
          <Suspense fallback={<DoctorSearchBarSkeleton />}>
            <DoctorSearchBar />
          </Suspense>
        </div>
      </AppHero>
      <main id="main" className="mx-auto grid w-full max-w-300 gap-10 px-5 py-10 sm:px-8 md:pt-19">
        <Suspense fallback={<SpecialtyFilterSkeleton />}>
          <SpecialtyFilter searchParams={searchParams} />
        </Suspense>
        <LiveAnnouncerProvider>
          <Suspense fallback={<DoctorResultsSkeleton />}>
            <DoctorSearchResults searchParams={searchParams} />
          </Suspense>
        </LiveAnnouncerProvider>
      </main>
    </>
  );
}
