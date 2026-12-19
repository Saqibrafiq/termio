import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DoctorResultsSkeleton } from '@/features/doctors';
import { LiveAnnouncerProvider } from '@/shared/ui/live-announcer';
import { AppHero } from '../_components/app-hero';
import { DoctorSearchResults } from './_components/doctor-search-results';
import { SpecialtyFilter, SpecialtyFilterSkeleton } from './_components/specialty-filter';

export const metadata: Metadata = { title: 'Find a doctor' };

/** Static hero; specialty chips and results stream in and follow the URL. */
export default function DoctorSearchPage({ searchParams }: PageProps<'/doctors'>) {
  return (
    <>
      <AppHero>
        <div className="grid max-w-160 gap-5 pt-10 sm:pt-16">
          <h1 className="text-3xl leading-tight text-on-hero sm:text-4xl">
            Book a doctor who has time for you <em className="text-accent-400">this week.</em>
          </h1>
          <p className="text-lg text-on-hero/85">
            Real, bookable availability from 36 practices in Erlangen, Nuremberg and Munich. Pick a
            time and you are done in under a minute.
          </p>
        </div>
      </AppHero>
      <main id="main" className="mx-auto grid w-full max-w-300 gap-10 px-5 py-10 sm:px-8">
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
