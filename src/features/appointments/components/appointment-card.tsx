import { CalendarPlus, Check, CircleCheckBig, Clock, MapPin, X } from 'lucide-react';
import Link from 'next/link';
import { Temporal } from 'temporal-polyfill';
import { getAppointmentCalendarPath } from '@/shared/lib/app-paths';
import { cn } from '@/shared/lib/cn';
import { formatLongDate, formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import { getShortAddress } from '@/shared/lib/short-address';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { buttonVariants } from '@/shared/ui/button';
import type { AppointmentListItem } from '../lib/patient-appointments';
import { SpokenSpace } from '@/shared/ui/spoken-space';

/** "10:20 – 10:40" in the practice's time zone. */
export function formatTimeRange({ start, end, doctor }: AppointmentListItem): string {
  return `${formatTime(Temporal.Instant.from(start), doctor.timeZone)} – ${formatTime(Temporal.Instant.from(end), doctor.timeZone)}`;
}

/** "Thursday 14 January, 09:40", for accessible names. */
export function describeAppointmentTime(item: AppointmentListItem): string {
  return `${formatLongDate(item.date)}, ${formatTime(Temporal.Instant.from(item.start), item.doctor.timeZone)}`;
}

const TILE_TONES = {
  brand: 'bg-brand-50 [&>:first-child]:text-brand-700',
  warning: 'bg-accent-50 [&>:first-child]:text-accent-700',
  muted: 'bg-surface-2 [&>:first-child]:text-muted-fg',
} as const;

function DateTile({ date, tone }: { date: string; tone: keyof typeof TILE_TONES }) {
  const [weekday = '', , month = ''] = formatShortDate(date).split(' ');
  return (
    <div
      aria-hidden
      className={cn(
        'grid h-16 w-14 shrink-0 content-center justify-items-center gap-1 rounded-md sm:h-24 sm:w-20',
        TILE_TONES[tone],
      )}
    >
      <span className="text-xs font-medium uppercase sm:text-sm">{weekday}</span>
      <span className="font-display text-2xl leading-none text-fg sm:text-4xl">
        {date.slice(8)}
      </span>
      <span className="text-xs text-muted-fg uppercase max-sm:hidden">{month}</span>
    </div>
  );
}

function StatusBadge({ tab }: { tab: AppointmentListItem['tab'] }) {
  if (tab === 'cancelled') {
    return (
      <Badge tone="danger">
        <X aria-hidden strokeWidth={2} />
        Cancelled
      </Badge>
    );
  }
  if (tab === 'past') {
    return (
      <Badge tone="neutral">
        <CircleCheckBig aria-hidden strokeWidth={1.75} />
        Completed
      </Badge>
    );
  }
  return (
    <Badge tone="brand">
      <Check aria-hidden strokeWidth={2} />
      Confirmed
    </Badge>
  );
}

const actionClasses = 'max-sm:h-11 max-sm:flex-1 max-sm:text-base';

export type AppointmentCardProps = {
  item: AppointmentListItem;
  /** Opens the cancel confirmation. Upcoming appointments only. */
  onCancel?: (item: AppointmentListItem) => void;
  /** Opens the reschedule sheet. Upcoming appointments only. */
  onReschedule?: (item: AppointmentListItem) => void;
};

/**
 * One appointment, as in the Appointment card design. Upcoming cards offer the calendar file
 * cancelling and rescheduling; within 24 hours online changes are locked and the practice's number is
 * shown instead. Past and cancelled cards link back to the doctor.
 */
export function AppointmentCard({ item, onCancel, onReschedule }: AppointmentCardProps) {
  const { doctor, tab } = item;
  const isUpcoming = tab === 'upcoming';
  const isLocked = isUpcoming && !item.canChange;
  const lockedNoticeId = `locked-${item.id}`;
  const when = describeAppointmentTime(item);
  const withDoctor = `${when} with ${doctor.displayName}`;

  return (
    <article
      aria-label={withDoctor}
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-4 rounded-lg border bg-surface-raised p-4 shadow-soft sm:gap-x-6 sm:p-6',
        isLocked ? 'border-accent-400' : 'border-border',
      )}
    >
      <div className="col-start-1 row-start-1 sm:row-span-2">
        <DateTile date={item.date} tone={isLocked ? 'warning' : isUpcoming ? 'brand' : 'muted'} />
      </div>

      <div className="col-start-2 row-start-1 flex flex-wrap items-center gap-x-3 gap-y-2 self-center sm:self-end">
        {item.relativeDay && (
          <Badge tone={isLocked ? 'warning' : 'brand'}>{item.relativeDay}</Badge>
        )}
        <p
          className={cn(
            'font-display text-xl leading-tight whitespace-nowrap sm:text-2xl',
            tab === 'cancelled' && 'text-muted-fg line-through',
          )}
        >
          {formatTimeRange(item)}
        </p>
      </div>

      <div className="col-start-3 row-start-1 self-start sm:self-end">
        <StatusBadge tab={tab} />
      </div>

      {/* Phones: the avatar spans name and address. Larger screens: the address sits below both. */}
      <div className="col-span-3 row-start-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:col-span-1 sm:col-start-2 sm:gap-y-2">
        <Avatar name={doctor.displayName} size="sm" className="max-sm:row-span-2 max-sm:size-10" />
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-medium">{doctor.displayName}</span>
          <SpokenSpace />
          <span className="text-muted-fg">{doctor.specialtyName}</span>
          <SpokenSpace />
        </p>
        <p className="flex items-center gap-2 text-muted-fg sm:col-span-2">
          <MapPin aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
          {getShortAddress(doctor.address, doctor.city)}
        </p>
      </div>

      {isLocked && (
        <p
          id={lockedNoticeId}
          className="col-span-3 row-start-3 flex gap-3 rounded-md bg-accent-50 px-4 py-3 text-fg sm:items-center"
        >
          <Clock
            aria-hidden
            strokeWidth={1.75}
            className="mt-0.5 size-5 shrink-0 text-accent-700 sm:mt-0"
          />
          <span className="flex-1 sm:flex sm:items-center sm:justify-between sm:gap-3">
            <span>
              Less than 24 hours left. Please call the practice<span className="sm:hidden">:</span>
              <span className="max-sm:hidden">.</span>
            </span>{' '}
            <a
              href={`tel:${doctor.practicePhone.replaceAll(' ', '')}`}
              className="rounded-sm font-medium text-brand-700 underline underline-offset-4 hover:text-brand-800"
            >
              {doctor.practicePhone}
            </a>
          </span>
        </p>
      )}

      <div
        className={cn(
          'col-span-3 flex items-center gap-3 sm:col-span-1 sm:col-start-3 sm:row-start-2 sm:justify-end sm:self-end',
          isLocked ? 'row-start-4' : 'row-start-3',
        )}
      >
        {isUpcoming ? (
          <>
            <a
              href={getAppointmentCalendarPath(item.id)}
              download
              aria-label={`Add to calendar: ${withDoctor}`}
              title="Add to calendar"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-fg transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-surface-2 sm:size-10"
            >
              <CalendarPlus aria-hidden strokeWidth={1.75} className="size-5" />
            </a>
            <button
              type="button"
              disabled={isLocked}
              aria-describedby={isLocked ? lockedNoticeId : undefined}
              aria-label={`Cancel appointment: ${withDoctor}`}
              onClick={() => onCancel?.(item)}
              className={cn(buttonVariants({ variant: 'ghost' }), actionClasses)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isLocked}
              aria-describedby={isLocked ? lockedNoticeId : undefined}
              aria-label={`Reschedule appointment: ${withDoctor}`}
              onClick={() => onReschedule?.(item)}
              className={cn(buttonVariants({ variant: 'secondary' }), actionClasses)}
            >
              Reschedule
            </button>
          </>
        ) : (
          <Link
            href={`/doctors/${doctor.slug}`}
            className={cn(buttonVariants({ variant: 'secondary' }), actionClasses)}
          >
            {tab === 'past' ? 'Book again' : 'Find a new time'}
            <span className="sr-only"> with {doctor.displayName}</span>
          </Link>
        )}
      </div>
    </article>
  );
}
