import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireRole } from '@/features/auth/server';
import { Skeleton } from '@/shared/ui/skeleton';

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

/** Placeholder for the doctor portal. Only the doctor role may see it. */
export default function DoctorSchedulePage() {
  return (
    <main id="main" className="mx-auto grid w-full max-w-316 gap-4 px-5 py-16 sm:px-8">
      <h1 className="text-4xl">Schedule</h1>
      <Suspense fallback={<Skeleton className="h-7 w-full max-w-prose" />}>
        <DoctorWelcome />
      </Suspense>
    </main>
  );
}
