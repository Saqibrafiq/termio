import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  BackToResults,
  DoctorDetailsSkeleton,
  DoctorProfileHeroSkeleton,
} from '@/features/doctors';
import { getDoctorBySlug, listDoctorSlugs } from '@/features/doctors/server';
import { cn } from '@/shared/lib/cn';
import { AppHero } from '../../_components/app-hero';
import {
  ProfileBooking,
  ProfileBookingSkeleton,
  ProfileDetails,
  ProfileHero,
} from './_components/profile-sections';

/**
 * Prerenders every profile, so its title, description and main content are in the first bytes of
 * the response; only the availability streams in. The build therefore needs the database. Doctors
 * added later are rendered on their first visit.
 */
export async function generateStaticParams() {
  const slugs = await listDoctorSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/doctors/[slug]'>): Promise<Metadata> {
  const doctor = await getDoctorBySlug((await params).slug);
  if (!doctor) return { title: 'Doctor not found' };
  return {
    title: `${doctor.displayName}, ${doctor.specialty.name}`,
    description: `See when ${doctor.displayName} (${doctor.specialty.name}, ${doctor.city}) has time and book an appointment online. A demo with fictional doctors and data.`,
  };
}

/**
 * Doctor profile (PLAN §6.2): cached profile data, the live slot picker in a booking card that
 * overlaps the hero on larger screens (and comes first on phones), then the practice details.
 */
export default function DoctorProfilePage({ params, searchParams }: PageProps<'/doctors/[slug]'>) {
  return (
    <>
      <AppHero
        mobileTitle="Doctor profile"
        mobileBack={
          <BackToResults
            aria-label="Back to results"
            className={cn(
              'grid size-11 place-items-center rounded-full bg-on-hero/10 text-on-hero',
              'hover:bg-on-hero/20 focus-visible:outline-on-hero [&_svg]:size-5',
            )}
          >
            {null}
          </BackToResults>
        }
      >
        <div className="grid gap-8 pt-2 sm:pt-6 lg:pr-114 lg:pb-12">
          <BackToResults className="-my-1 inline-flex w-fit items-center gap-1 rounded-sm py-1 text-sm text-on-hero/85 hover:text-on-hero focus-visible:outline-on-hero max-md:hidden" />
          <Suspense fallback={<DoctorProfileHeroSkeleton />}>
            <ProfileHero params={params} />
          </Suspense>
        </div>
      </AppHero>
      <main
        id="main"
        className="mx-auto grid w-full max-w-300 gap-6 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_28rem] lg:items-start lg:gap-10 lg:py-12"
      >
        <div className="lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:-mt-84">
          <Suspense fallback={<ProfileBookingSkeleton />}>
            <ProfileBooking params={params} searchParams={searchParams} />
          </Suspense>
        </div>
        <div className="grid gap-6 lg:col-start-1 lg:row-start-1">
          <Suspense fallback={<DoctorDetailsSkeleton />}>
            <ProfileDetails params={params} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
