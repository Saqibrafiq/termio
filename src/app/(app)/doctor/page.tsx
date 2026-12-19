import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireRole } from '@/features/auth/server';
import { Skeleton } from '@/shared/ui/skeleton';
import { AppHero } from '../_components/app-hero';

export const metadata: Metadata = { title: 'Schedule' };

async function DoctorWelcome() {
  const doctor = await requireRole('doctor');
  return (
    <p className="max-w-prose text-lg text-muted-fg">
      Signed in as {doctor.name}. Today’s timeline, the week view and the availability editor arrive
      in a later phase.
    </p>
  );
}

/** Placeholder for the doctor portal, which gets its own sidebar layout later. */
export default function DoctorSchedulePage() {
  return (
    <>
      <AppHero>
        <h1 className="pt-10 text-4xl text-on-hero sm:pt-16">Schedule</h1>
      </AppHero>
      <main id="main" className="mx-auto grid w-full max-w-300 gap-4 px-5 py-12 sm:px-8">
        <Suspense fallback={<Skeleton className="h-7 w-full max-w-prose" />}>
          <DoctorWelcome />
        </Suspense>
      </main>
    </>
  );
}
