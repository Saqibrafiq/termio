import type { Metadata } from 'next';
import { Suspense } from 'react';
import { isOpenAt, OpeningHoursCard, summarizeOpeningHours } from '@/features/availability';
import { listWeeklyRules } from '@/features/availability/server';
import { Skeleton } from '@/shared/ui/skeleton';
import { loadPortalDoctor } from '../_lib/load-portal-doctor';

export const metadata: Metadata = { title: 'Availability' };

async function OpeningHours() {
  const { doctor, now } = await loadPortalDoctor();
  const local = now.toZonedDateTimeISO(doctor.timeZone);
  const rules = await listWeeklyRules({ doctorId: doctor.id, date: local.toPlainDate() });
  return (
    <OpeningHoursCard
      rows={summarizeOpeningHours(rules)}
      today={local.dayOfWeek}
      isOpenNow={isOpenAt(rules, local)}
    />
  );
}

/** The doctor's weekly hours as patients see them. Editing them arrives with the next update. */
export default function AvailabilityPage() {
  return (
    <>
      <header className="max-md:rounded-b-xl max-md:bg-hero max-md:text-on-hero">
        <div className="grid gap-2 px-5 pt-6 pb-8 md:px-6 md:pt-8 md:pb-6 lg:px-8">
          <p className="text-on-hero/85 md:text-lg md:text-muted-fg">
            Changes apply to new bookings only
          </p>
          <h1 className="text-3xl leading-tight md:text-4xl">Availability</h1>
        </div>
      </header>
      <main id="main" className="grid max-w-xl gap-6 px-5 pb-8 max-md:pt-6 md:px-6 lg:px-8">
        <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
          <OpeningHours />
        </Suspense>
      </main>
    </>
  );
}
