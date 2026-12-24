import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import {
  addDays,
  AppointmentSheet,
  getWeekDates,
  getWeekLabel,
  getWeekStart,
  loadScheduleParams,
  WeekAgenda,
  WeekGrid,
  WeekSkeleton,
} from '@/features/schedule';
import { loadSchedule } from '@/features/schedule/server';
import { cn } from '@/shared/lib/cn';
import { formatDateRange } from '@/shared/lib/format-date-time';
import { buttonVariants } from '@/shared/ui/button';
import { iconButtonVariants } from '@/shared/ui/icon-button';
import { Skeleton } from '@/shared/ui/skeleton';
import { loadPortalDoctor } from '../_lib/load-portal-doctor';

export const metadata: Metadata = { title: 'Week' };

type WeekNavigation = { previousHref: string; thisWeekHref: string; nextHref: string };

function weekHref(weekStart: string, currentWeekStart: string): string {
  return weekStart === currentWeekStart ? '/doctor/week' : `/doctor/week?week=${weekStart}`;
}

function WeekArrows({
  navigation,
  isThisWeek,
  appearance,
}: {
  navigation: WeekNavigation;
  isThisWeek: boolean;
  appearance: 'surface' | 'on-hero';
}) {
  const arrowClasses = iconButtonVariants({
    variant: appearance === 'on-hero' ? 'on-hero' : 'outline',
  });
  return (
    <nav aria-label="Week" className="flex items-center gap-2">
      <Link
        href={navigation.previousHref}
        aria-label="Previous week"
        className={cn(arrowClasses, appearance === 'surface' && 'size-11')}
      >
        <ChevronLeft aria-hidden strokeWidth={1.75} />
      </Link>
      {appearance === 'surface' && (
        <Link
          href={navigation.thisWeekHref}
          aria-current={isThisWeek ? 'date' : undefined}
          className={buttonVariants({ variant: 'secondary' })}
        >
          This week
        </Link>
      )}
      <Link
        href={navigation.nextHref}
        aria-label="Next week"
        className={cn(arrowClasses, appearance === 'surface' && 'size-11')}
      >
        <ChevronRight aria-hidden strokeWidth={1.75} />
      </Link>
    </nav>
  );
}

async function Week({ searchParams }: { searchParams: PageProps<'/doctor/week'>['searchParams'] }) {
  const { doctor, now, today, nowMinute, nowTime } = await loadPortalDoctor();
  const params = loadScheduleParams(await searchParams);
  const currentWeekStart = getWeekStart(today);
  const weekStart = getWeekStart(params.week ?? today);
  const dates = getWeekDates(weekStart);
  const weekEnd = dates.at(-1) ?? weekStart;
  const schedule = await loadSchedule({ doctor, dates, now });

  const booked = schedule.days.reduce((total, day) => total + day.bookedCount, 0);
  const free = schedule.days.reduce((total, day) => total + day.freeTimes.length, 0);
  const weekLabel = getWeekLabel(weekStart);
  const isThisWeek = weekStart === currentWeekStart;
  const navigation: WeekNavigation = {
    previousHref: weekHref(addDays(weekStart, -7), currentWeekStart),
    thisWeekHref: '/doctor/week',
    nextHref: weekHref(addDays(weekStart, 7), currentWeekStart),
  };

  return (
    <>
      <header className="max-md:rounded-b-xl max-md:bg-hero max-md:text-on-hero">
        <div className="flex items-start justify-between gap-6 px-5 pt-6 pb-8 md:items-end md:px-6 md:pt-8 md:pb-6 lg:px-8">
          <div className="grid gap-2">
            <p className="text-on-hero/85 md:text-lg md:text-muted-fg">
              {weekLabel}
              <span className="max-md:hidden">
                {' '}
                · {booked} booked · {free} free
              </span>
            </p>
            <h1 className="text-3xl leading-tight md:text-4xl">
              <span className="md:hidden">
                {formatDateRange(weekStart, weekEnd, { withYear: false })}
              </span>
              <span className="max-md:hidden">{formatDateRange(weekStart, weekEnd)}</span>
            </h1>
            <ul aria-label="This week in numbers" className="mt-2 flex flex-wrap gap-2 md:hidden">
              {[`${booked} booked`, `${free} free`].map((label) => (
                <li key={label} className="rounded-full bg-on-hero/10 px-4 py-1.5 font-medium">
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <div className="md:hidden">
            <WeekArrows navigation={navigation} isThisWeek={isThisWeek} appearance="on-hero" />
          </div>
          <div className="max-md:hidden">
            <WeekArrows navigation={navigation} isThisWeek={isThisWeek} appearance="surface" />
          </div>
        </div>
      </header>
      <main id="main" className="px-5 pb-8 max-md:pt-6 md:px-6 lg:px-8">
        <div className="max-lg:hidden">
          <WeekGrid schedule={schedule} today={today} nowMinute={nowMinute} />
        </div>
        <div className="lg:hidden">
          <WeekAgenda days={schedule.days} today={today} nowMinute={nowMinute} nowTime={nowTime} />
        </div>
      </main>
      <AppointmentSheet
        entries={schedule.days.flatMap((day) => day.entries)}
        timeZone={doctor.timeZone}
        now={now.toString()}
      />
    </>
  );
}

function WeekPageSkeleton() {
  return (
    <>
      <div aria-hidden className="h-48 bg-hero max-md:rounded-b-xl md:hidden" />
      <div aria-hidden className="grid gap-3 px-6 pt-8 pb-6 max-md:hidden lg:px-8">
        <Skeleton className="h-7 w-60" />
        <Skeleton className="h-12 w-96" />
      </div>
      <div className="px-5 pb-8 max-md:pt-6 md:px-6 lg:px-8">
        <WeekSkeleton />
      </div>
    </>
  );
}

/** The doctor's week: a seven-column grid on large screens, an agenda list on smaller ones. */
export default function WeekPage({ searchParams }: PageProps<'/doctor/week'>) {
  return (
    <Suspense fallback={<WeekPageSkeleton />}>
      <Week searchParams={searchParams} />
    </Suspense>
  );
}
