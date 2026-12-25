import { Check, ChevronRight, Coffee } from 'lucide-react';
import { Fragment } from 'react';
import { cn } from '@/shared/lib/cn';
import { formatMinute } from '../lib/build-schedule';
import type { ScheduleDay } from '../lib/schedule-types';
import { AppointmentButton } from './appointment-button';
import { HIDDEN_STATE_TEXT } from './describe-entry';
import { NowMarker } from './now-marker';
import { SpokenSpace } from '@/shared/ui/spoken-space';

const ROW_CLASSES: Record<string, string> = {
  done: 'text-muted-fg',
  next: 'bg-brand-600 text-on-brand',
  upcoming: 'shadow-[inset_3px_0_0_var(--brand-600)]',
  cancelled: 'text-muted-fg line-through',
};

/**
 * A day as a list (phones, and each day of the week agenda): time, patient and reason, breaks
 * in between, and the "now" line on today.
 */
export function AgendaList({
  day,
  nowMinute,
  nowTime,
  dateLabel,
  className,
}: {
  day: ScheduleDay;
  nowMinute: number | null;
  nowTime: string;
  /** Added to each accessible name in the week agenda ("Tue 12 Jan"). */
  dateLabel?: string;
  className?: string;
}) {
  const breaks = day.blocks.filter((block) => block.kind === 'break');
  const nowIndex =
    nowMinute === null ? -1 : day.entries.findIndex((entry) => entry.endMinute > nowMinute);
  const showNowAtEnd = nowMinute !== null && nowIndex === -1 && day.entries.length > 0;

  return (
    <ol
      className={cn('overflow-hidden rounded-lg border border-border bg-surface-raised', className)}
    >
      {day.entries.map((entry, index) => {
        const breakBefore = breaks.find(
          (block) =>
            block.startMinute >= (day.entries[index - 1]?.endMinute ?? 0) &&
            block.endMinute <= entry.startMinute,
        );
        return (
          <Fragment key={entry.id}>
            {breakBefore && (
              <li className="flex items-center gap-3 border-t border-border bg-accent-50 px-4 py-3 text-accent-700 first:border-t-0">
                <Coffee aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />
                {formatMinute(breakBefore.startMinute)} – {formatMinute(breakBefore.endMinute)} ·
                Break
              </li>
            )}
            {index === nowIndex && (
              <li aria-hidden className="border-t border-border px-4 py-2 first:border-t-0">
                <NowMarker time={nowTime} label="Now" />
              </li>
            )}
            <li className="border-t border-border first:border-t-0">
              <AppointmentButton
                appointmentId={entry.id}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left',
                  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600',
                  ROW_CLASSES[entry.state],
                )}
              >
                {dateLabel && <span className="sr-only">{dateLabel} </span>}
                <span
                  className={cn(
                    'w-12 shrink-0 tabular-nums',
                    entry.state === 'upcoming' && 'text-brand-700',
                  )}
                >
                  {entry.time}
                </span>
                <SpokenSpace />
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-lg">{entry.patientName}</span>
                  <SpokenSpace />
                  {entry.reason && (
                    <span
                      className={cn(
                        'truncate',
                        entry.state === 'next' ? 'text-on-brand/85' : 'text-muted-fg',
                      )}
                    >
                      {entry.reason}
                    </span>
                  )}
                </span>
                <span className="sr-only">{HIDDEN_STATE_TEXT[entry.state]}</span>
                {entry.state === 'done' && (
                  <Check aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />
                )}
                {entry.state === 'next' && (
                  <>
                    <SpokenSpace />
                    <span className="shrink-0 rounded-full bg-accent-400 px-3 py-1 text-sm font-medium text-on-accent">
                      Next
                    </span>
                  </>
                )}
                {entry.state === 'upcoming' && (
                  <ChevronRight
                    aria-hidden
                    strokeWidth={1.75}
                    className="size-5 shrink-0 text-muted-fg"
                  />
                )}
              </AppointmentButton>
            </li>
          </Fragment>
        );
      })}
      {showNowAtEnd && (
        <li aria-hidden className="border-t border-border px-4 py-2">
          <NowMarker time={nowTime} label="Now" />
        </li>
      )}
    </ol>
  );
}
