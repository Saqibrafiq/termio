import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { AccountSheet } from '@/features/auth';
import { AvailabilityEditor } from '@/features/availability';
import { getAvailabilityDoctor, getAvailabilitySettings } from '@/features/availability/server';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { buttonVariants } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { loadPortalDoctor } from '../_lib/load-portal-doctor';

export const metadata: Metadata = { title: 'Availability' };

async function Editor() {
  const { user, now } = await loadPortalDoctor();
  const doctor = await getAvailabilityDoctor(user.id);
  if (!doctor) return null;
  const settings = await getAvailabilitySettings({ doctor, now });
  // A new key after each save starts the editor again from what was saved.
  const savedVersion = JSON.stringify([
    settings.slotMinutes,
    settings.days,
    settings.timeOff.map((entry) => entry.id),
  ]);
  return <AvailabilityEditor key={savedVersion} settings={settings} now={now.toString()} />;
}

async function HeaderActions() {
  const { user, doctor } = await loadPortalDoctor();
  return (
    <>
      <Link
        href={`/doctors/${doctor.slug}`}
        className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'max-md:hidden')}
      >
        <ArrowRight aria-hidden />
        Preview as patient
      </Link>
      <AccountSheet
        user={user}
        trigger={
          <button
            type="button"
            aria-label={`Account: ${user.name}`}
            className="cursor-pointer rounded-full focus-visible:outline-on-hero md:hidden"
          >
            <Avatar name={user.name} className="size-14 text-lg" />
          </button>
        }
      />
    </>
  );
}

function EditorSkeleton() {
  return (
    <div
      aria-hidden
      className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:grid-rows-[auto_1fr] xl:items-start"
    >
      <Skeleton className="h-56 rounded-lg xl:col-start-2 xl:row-start-1" />
      <Skeleton className="h-200 rounded-lg max-md:h-140 xl:col-start-1 xl:row-span-2 xl:row-start-1" />
      <Skeleton className="h-96 rounded-lg xl:col-start-2" />
    </div>
  );
}

/** The doctor's weekly hours, appointment length and time off, saved together. */
export default function AvailabilityPage() {
  return (
    <>
      <header className="max-md:rounded-b-xl max-md:bg-hero max-md:text-on-hero">
        <div className="flex items-start justify-between gap-6 px-5 pt-6 pb-8 md:items-end md:px-6 md:pt-8 md:pb-6 lg:px-8">
          <div className="grid gap-2">
            <p className="text-on-hero/85 md:text-lg md:text-muted-fg">
              Changes apply to new bookings only
            </p>
            <h1 className="text-3xl leading-tight md:text-4xl">Availability</h1>
          </div>
          <Suspense fallback={null}>
            <HeaderActions />
          </Suspense>
        </div>
      </header>
      <main id="main" className="px-5 pb-8 max-md:pt-6 md:px-6 lg:px-8">
        <Suspense fallback={<EditorSkeleton />}>
          <Editor />
        </Suspense>
      </main>
    </>
  );
}
