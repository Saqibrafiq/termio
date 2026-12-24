import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { ProgressRing } from './progress-ring';

export type DayNavigation = { previousHref: string; todayHref: string; nextHref: string };

const navButtonClasses =
  'grid h-11 place-items-center rounded-full bg-on-hero/10 text-on-hero transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-on-hero/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-hero';

/**
 * The green hero of Today, as in the design: date, greeting, a one-line summary, day arrows,
 * visits done, and (desktop) the next patient. On phones it runs edge to edge with the account
 * button, and the next patient follows below the hero.
 */
export function TodayHero({
  dateLabel,
  greeting,
  doctorName,
  summary,
  done,
  total,
  navigation,
  isToday,
  nextPatient,
  account,
}: {
  dateLabel: string;
  greeting: string;
  doctorName: string;
  summary: string;
  done: number;
  total: number;
  navigation: DayNavigation;
  isToday: boolean;
  /** The next patient card for the desktop hero. */
  nextPatient?: ReactNode;
  /** The account button shown on phones. */
  account?: ReactNode;
}) {
  return (
    <header className="bg-hero text-on-hero max-md:rounded-b-xl md:mx-6 md:mt-6 md:rounded-xl lg:mx-8 lg:mt-8">
      <div className="grid gap-6 px-5 pt-6 pb-8 md:grid-cols-[1fr_auto] md:items-center md:gap-10 md:p-10 xl:grid-cols-[1fr_auto_minmax(0,24rem)]">
        <div className="grid gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="grid gap-2">
              <p className="text-on-hero/85 md:text-lg">{dateLabel}</p>
              <h1 className="text-3xl leading-tight text-balance md:text-4xl">
                {greeting}, <em className="text-accent-400">{doctorName}</em>
              </h1>
            </div>
            {account && <div className="md:hidden">{account}</div>}
          </div>
          <p className="text-lg text-on-hero/85 max-md:hidden">{summary}</p>
          <nav aria-label="Day" className="flex items-center gap-2 max-md:hidden">
            <Link
              href={navigation.previousHref}
              aria-label="Previous day"
              className={cn(navButtonClasses, 'w-11')}
            >
              <ChevronLeft aria-hidden strokeWidth={1.75} className="size-5" />
            </Link>
            <Link
              href={navigation.todayHref}
              aria-current={isToday ? 'date' : undefined}
              className={cn(navButtonClasses, 'px-5 font-medium')}
            >
              Today
            </Link>
            <Link
              href={navigation.nextHref}
              aria-label="Next day"
              className={cn(navButtonClasses, 'w-11')}
            >
              <ChevronRight aria-hidden strokeWidth={1.75} className="size-5" />
            </Link>
          </nav>
        </div>

        <div className="max-md:hidden">
          <ProgressRing done={done} total={total} />
        </div>
        {nextPatient && <div className="max-xl:hidden">{nextPatient}</div>}

        {/* Phones: visits done and the summary in one card. */}
        <div className="flex items-center gap-5 rounded-lg border border-on-hero/15 bg-on-hero/10 p-5 md:hidden">
          <ProgressRing done={done} total={total} size="md" />
          <div className="grid gap-1">
            <p className="text-xl font-medium">
              {done} of {total} visits done
            </p>
            <p className="text-on-hero/85">{summary}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
