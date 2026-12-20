import { CalendarDays, Search } from 'lucide-react';
import type { Metadata } from 'next';
import { io } from 'next/cache';
import Link from 'next/link';
import type { SearchParams } from 'nuqs/server';
import { cache, Suspense } from 'react';
import { Temporal } from 'temporal-polyfill';
import {
  AppointmentLists,
  AppointmentListsSkeleton,
  describeAppointmentLists,
  FindAnotherDoctorCard,
  GoodToKnowCard,
  loadRescheduleParams,
} from '@/features/appointments';
import { countFreeSlots } from '@/features/availability/server';
import { getCalendarWeek, SEARCH_TIME_ZONE } from '@/features/doctors';
import { cn } from '@/shared/lib/cn';
import { formatLongDate, formatShortDate, formatTimeZoneCity } from '@/shared/lib/format-date-time';
import { buttonVariants } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { AppHero } from '../_components/app-hero';
import { loadAppointmentLists } from './_lib/load-appointment-lists';
import { loadRescheduleWeek } from './_lib/load-reschedule-week';

export const metadata: Metadata = { title: 'My appointments' };

async function TodayChip() {
  await io();
  const today = Temporal.Now.zonedDateTimeISO(SEARCH_TIME_ZONE).toPlainDate().toString();
  return (
    <p className="inline-flex h-8 w-fit items-center gap-2 rounded-full border-on-hero/20 text-sm text-on-hero sm:border sm:bg-on-hero/10 sm:px-3.5">
      <CalendarDays aria-hidden strokeWidth={1.75} className="size-4 text-accent-400" />
      <span className="max-sm:hidden">Today is {formatLongDate(today).replace(' ', ', ')}</span>
      <span className="sm:hidden">
        {formatShortDate(today).split(' ')[0]},{' '}
        {formatLongDate(today).split(' ').slice(1).join(' ')}
      </span>
    </p>
  );
}

async function AppointmentsSummary() {
  const lists = await loadAppointmentLists();
  return <p className="text-lg text-on-hero/85">{describeAppointmentLists(lists)}</p>;
}

/** Free times across all practices; the sidebar shows in the loading state too. */
const countFreeAppointments = cache(async () => {
  await io();
  const now = Temporal.Now.instant();
  const thisWeek = await countFreeSlots({
    now,
    ...getCalendarWeek({ now, timeZone: SEARCH_TIME_ZONE }),
  });
  if (thisWeek > 0) return { freeCount: thisWeek, week: 'this week' } as const;
  // Late on a Sunday this week has nothing left: count next week instead.
  const nextWeek = await countFreeSlots({
    now,
    ...getCalendarWeek({ now, timeZone: SEARCH_TIME_ZONE, weeksAhead: 1 }),
  });
  return { freeCount: nextWeek, week: 'next week' } as const;
});

async function FreeAppointments() {
  return <FindAnotherDoctorCard {...await countFreeAppointments()} />;
}

function Sidebar() {
  return (
    <>
      <GoodToKnowCard />
      <Suspense fallback={<Skeleton className="h-56 rounded-lg" />}>
        <FreeAppointments />
      </Suspense>
    </>
  );
}

async function Appointments({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const lists = await loadAppointmentLists();
  const rescheduleWeek = await loadRescheduleWeek({
    params: loadRescheduleParams(await searchParams),
    upcoming: lists.upcoming,
  });
  const today = Temporal.Now.zonedDateTimeISO(SEARCH_TIME_ZONE).toPlainDate().toString();
  return (
    <AppointmentLists
      lists={lists}
      today={today}
      rescheduleWeek={rescheduleWeek}
      timeZoneCity={formatTimeZoneCity(SEARCH_TIME_ZONE)}
      aside={<Sidebar />}
    />
  );
}

/** The patient's appointments: hero with a summary, tabs with cards, rules in the sidebar. */
export default function AppointmentsPage({ searchParams }: PageProps<'/appointments'>) {
  return (
    <>
      <AppHero>
        <div className="flex flex-wrap items-end justify-between gap-6 pt-6 sm:pt-16">
          <div className="grid gap-4 sm:gap-5">
            <Suspense
              fallback={<div aria-hidden className="h-8 w-60 rounded-full bg-on-hero/10" />}
            >
              <TodayChip />
            </Suspense>
            <h1 className="text-4xl leading-tight text-on-hero">My appointments</h1>
            <Suspense
              fallback={
                <div aria-hidden className="h-7 w-80 max-w-full rounded-sm bg-on-hero/10" />
              }
            >
              <AppointmentsSummary />
            </Suspense>
          </div>
          <Link
            href="/doctors"
            className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }), 'max-sm:hidden')}
          >
            <Search aria-hidden />
            Book another appointment
          </Link>
        </div>
      </AppHero>
      <main id="main" className="mx-auto w-full max-w-300 px-5 py-8 sm:px-8 sm:py-12">
        <Suspense fallback={<AppointmentListsSkeleton aside={<Sidebar />} />}>
          <Appointments searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
