import Link from 'next/link';
import { cn } from '@/shared/lib/cn';
import { formatLongDate, formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import { Avatar } from '@/shared/ui/avatar';
import { timeChipVariants } from '@/shared/ui/time-chip';
import type { DoctorSearchResult } from '../lib/rank-doctors';
import { getDoctorProfileHref } from './doctor-card';

function getDayLabel(date: string, today: string, tomorrow: string): string {
  if (date === today) return 'Today';
  if (date === tomorrow) return 'Tomorrow';
  return formatShortDate(date);
}

/**
 * The soonest free appointment of a few doctors, shown in the search hero. Each time opens
 * that doctor's profile with the time selected.
 */
export function NextFreeCard({
  doctors,
  today,
  tomorrow,
  className,
}: {
  doctors: readonly DoctorSearchResult[];
  /** ISO dates in the practice time zone, for the "Today" / "Tomorrow" labels. */
  today: string;
  tomorrow: string;
  className?: string;
}) {
  const rows = doctors.flatMap((doctor) => {
    const day = doctor.nextFreeDay;
    const first = day?.slots[0];
    return day && first ? [{ doctor, date: day.date, start: first.start }] : [];
  });
  if (rows.length === 0) return null;

  return (
    <section
      aria-labelledby="next-free-heading"
      className={cn('rounded-lg bg-surface-raised p-5 text-fg shadow-raised', className)}
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="next-free-heading" className="font-sans text-sm text-muted-fg">
          Next free appointments
        </h2>
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-brand-50 px-2.5 text-xs font-medium text-brand-700">
          <span aria-hidden className="size-1.5 rounded-full bg-success" />
          Live
        </span>
      </div>
      <ul className="mt-3 grid gap-1">
        {rows.map(({ doctor, date, start }, index) => {
          const time = formatTime(start, doctor.timeZone);
          return (
            <li key={doctor.id} className="flex items-center gap-3 py-1.5">
              <Avatar name={doctor.displayName} size="sm" />
              <div className="grid min-w-0 flex-1">
                <span className="truncate text-sm font-medium">{doctor.displayName}</span>
                <span className="truncate text-xs text-muted-fg">
                  {doctor.specialty.name} · {getDayLabel(date, today, tomorrow)}
                </span>
              </div>
              <Link
                href={getDoctorProfileHref(doctor.slug, { slot: start.toString() })}
                aria-label={`${time} on ${formatLongDate(date)} with ${doctor.displayName}`}
                data-selected={index === 0 ? '' : undefined}
                className={timeChipVariants({ size: 'sm' })}
              >
                {time}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
