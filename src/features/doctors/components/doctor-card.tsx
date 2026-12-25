import { CalendarDays, MapPin } from 'lucide-react';
import Link from 'next/link';
import { BOOKING_HORIZON_DAYS } from '@/shared/config/policies';
import { cn } from '@/shared/lib/cn';
import { formatLongDate, formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import { Avatar } from '@/shared/ui/avatar';
import { buttonVariants } from '@/shared/ui/button';
import { timeChipVariants } from '@/shared/ui/time-chip';
import type { DoctorSearchResult } from '../lib/rank-doctors';
import { getInsuranceLabel, getLanguageLabel } from '../lib/search-options';
import { DoctorTimeLink } from './doctor-time-link';
import { DOCTOR_TRANSITION_TYPES, DoctorTransition } from './doctor-transition';
import { SpecialtyIcon } from './specialty-icon';
import { SpokenSpace } from '@/shared/ui/spoken-space';

/** Times shown on a card; the rest are behind "+N more". */
const VISIBLE_TIMES = 3;

export function getDoctorProfileHref(slug: string, search?: Record<string, string>): string {
  const query = search ? `?${new URLSearchParams(search).toString()}` : '';
  return `/doctors/${slug}${query}`;
}

function NextFreeDay({ doctor }: { doctor: DoctorSearchResult }) {
  const day = doctor.nextFreeDay;
  if (!day || day.slots.length === 0) {
    return (
      <p className="rounded-md border border-border p-4 text-sm text-muted-fg">
        No free times in the next {BOOKING_HORIZON_DAYS} days.
      </p>
    );
  }
  const longDate = formatLongDate(day.date);
  const hiddenCount = day.slots.length - VISIBLE_TIMES;
  return (
    <div className="grid gap-3 rounded-md border border-border p-4">
      <p className="flex items-center gap-2 text-sm">
        <span aria-hidden className="size-2 rounded-full bg-accent-400" />
        <span className="text-accent-700">Next free</span>
        <SpokenSpace />
        <span className="ml-auto font-medium text-fg">
          <span aria-hidden>{formatShortDate(day.date)}</span>
          <span className="sr-only">{longDate}</span>
        </span>
      </p>
      {/* Three equal columns that shrink to fit, then "+N more": never wider than the card. */}
      <ul className="grid grid-cols-[repeat(3,minmax(0,4rem))_1fr] items-center gap-2">
        {day.slots.slice(0, VISIBLE_TIMES).map((slot) => {
          const time = formatTime(slot.start, doctor.timeZone);
          return (
            <li key={slot.start.toString()}>
              <DoctorTimeLink
                href={getDoctorProfileHref(doctor.slug, { slot: slot.start.toString() })}
                aria-label={`${time} on ${longDate} with ${doctor.displayName}`}
                className={cn(timeChipVariants({ size: 'sm' }), 'w-full min-w-0 px-2')}
              >
                {time}
              </DoctorTimeLink>
            </li>
          );
        })}
        {hiddenCount > 0 && (
          <li className="justify-self-end whitespace-nowrap">
            <DoctorTimeLink
              href={getDoctorProfileHref(doctor.slug, { date: day.date })}
              className="-my-1 inline-block rounded-sm py-1 text-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              +{hiddenCount} more<span className="sr-only"> times on {longDate}</span>
            </DoctorTimeLink>
          </li>
        )}
      </ul>
    </div>
  );
}

/** Search result: who, where, which languages and insurance, and the next free times. */
export function DoctorCard({ doctor }: { doctor: DoctorSearchResult }) {
  // Loaded ahead in full (profiles are prerendered): the name has to be there when the page
  // changes, or DoctorTransition has nothing to move the card's name to.
  const profileHref = getDoctorProfileHref(doctor.slug);
  return (
    <article
      className={cn(
        'flex h-full flex-col gap-5 rounded-lg border border-border bg-surface-raised p-6 shadow-soft',
        'transition-[border-color,box-shadow] duration-(--duration-base) ease-(--ease-out)',
        'hover:border-brand-500 hover:shadow-raised',
      )}
    >
      <header className="flex items-start gap-4">
        <DoctorTransition part="avatar" slug={doctor.slug}>
          <Avatar name={doctor.displayName} />
        </DoctorTransition>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <DoctorTransition part="name" slug={doctor.slug}>
            <h3 className="w-fit font-display text-xl leading-tight text-fg">
              <Link
                href={profileHref}
                prefetch
                transitionTypes={DOCTOR_TRANSITION_TYPES}
                className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                {doctor.displayName}
              </Link>
            </h3>
          </DoctorTransition>
          <p className="text-sm text-brand-700">{doctor.specialty.name}</p>
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-50 text-brand-700">
          <SpecialtyIcon slug={doctor.specialty.slug} className="size-5" />
        </span>
      </header>

      <p className="flex items-center gap-2 text-sm text-muted-fg">
        <MapPin aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
        {doctor.street}, {doctor.city}
      </p>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <p className="sr-only">
          Speaks {doctor.languages.map(getLanguageLabel).join(', ')}. Insurance:{' '}
          {doctor.insurance.map(getInsuranceLabel).join(', ')}.
        </p>
        {doctor.languages.map((code) => (
          <span
            key={code}
            aria-hidden
            className="inline-flex h-6 items-center rounded-sm border border-border px-1.5 text-muted-fg uppercase"
          >
            {code}
          </span>
        ))}
        <span aria-hidden className="size-1 rounded-full bg-muted-fg" />
        {doctor.insurance.map((insurance) => (
          <span
            key={insurance}
            aria-hidden
            className="inline-flex h-6 items-center rounded-full bg-surface-2 px-2.5 text-muted-fg"
          >
            {getInsuranceLabel(insurance)}
          </span>
        ))}
      </div>

      <NextFreeDay doctor={doctor} />

      <Link
        href={profileHref}
        prefetch
        transitionTypes={DOCTOR_TRANSITION_TYPES}
        className={cn(buttonVariants({ variant: 'secondary', size: 'md' }), 'mt-auto w-full')}
      >
        <CalendarDays aria-hidden strokeWidth={1.75} />
        View all availability<span className="sr-only"> of {doctor.displayName}</span>
      </Link>
    </article>
  );
}
