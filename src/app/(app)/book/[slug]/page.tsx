import { CalendarDays } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Temporal } from 'temporal-polyfill';
import { getSlotDate, loadSlotPickerParams } from '@/features/booking';
import { getDoctorProfileHref } from '@/features/doctors';
import { getDoctorBySlug } from '@/features/doctors/server';
import { formatLongDate, formatTime } from '@/shared/lib/format-date-time';
import { buttonVariants } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { notFound } from 'next/navigation';
import { AppHero } from '../../_components/app-hero';

export const metadata: Metadata = { title: 'Book an appointment' };

async function ChosenSlot({ params, searchParams }: PageProps<'/book/[slug]'>) {
  const { slot } = loadSlotPickerParams(await searchParams);
  const doctor = await getDoctorBySlug((await params).slug);
  if (!doctor) notFound();
  const date = getSlotDate(slot, doctor.timeZone);
  return (
    <Card className="grid gap-5">
      {slot && date ? (
        <div className="flex items-center gap-4">
          <CalendarDays aria-hidden strokeWidth={1.75} className="size-6 text-brand-700" />
          <div className="grid gap-0.5">
            <p className="font-medium">
              {formatLongDate(date).replace(' ', ', ')} ·{' '}
              {formatTime(Temporal.Instant.from(slot), doctor.timeZone)}
            </p>
            <p className="text-sm text-muted-fg">
              {doctor.slotMinutes} min with {doctor.displayName}
            </p>
          </div>
        </div>
      ) : (
        <p>No time chosen yet.</p>
      )}
      <p className="text-muted-fg">
        Booking opens in the next update. Your chosen time is kept in the link.
      </p>
      <Link
        href={getDoctorProfileHref(doctor.slug, slot ? { slot } : undefined)}
        className={buttonVariants({ variant: 'secondary', className: 'w-fit' })}
      >
        Back to {doctor.displayName}
      </Link>
    </Card>
  );
}

/** Placeholder for the booking flow (Phase 4): shows the chosen time and links back. */
export default function BookPage(props: PageProps<'/book/[slug]'>) {
  return (
    <>
      <AppHero>
        <h1 className="pt-6 text-3xl text-on-hero sm:pt-10 sm:text-4xl">Book an appointment</h1>
      </AppHero>
      <main id="main" className="mx-auto grid w-full max-w-200 px-5 py-10 sm:px-8">
        <Suspense fallback={<Skeleton className="h-52 rounded-lg" />}>
          <ChosenSlot {...props} />
        </Suspense>
      </main>
    </>
  );
}
