import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { BookingPageContent } from '@/features/booking';
import { Skeleton } from '@/shared/ui/skeleton';
import { AppHero } from '../../_components/app-hero';
import { loadBooking } from './_lib/load-booking';

export const metadata: Metadata = { title: 'Confirm your appointment' };

async function Booking(props: PageProps<'/book/[slug]'>) {
  const booking = await loadBooking(props);
  if (!booking) notFound();
  return <BookingPageContent {...booking} />;
}

/** Booking on its own page, for direct links and refreshes; from the profile it opens as a modal. */
export default function BookPage(props: PageProps<'/book/[slug]'>) {
  return (
    <>
      <AppHero mobileTitle="Book an appointment" />
      <main id="main" className="mx-auto grid w-full max-w-160 px-5 py-6 sm:px-8 sm:py-10">
        <Suspense fallback={<Skeleton className="h-150 rounded-lg" />}>
          <Booking {...props} />
        </Suspense>
      </main>
    </>
  );
}
