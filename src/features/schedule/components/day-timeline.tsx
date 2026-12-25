import { Check, Coffee } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatMinute } from '../lib/build-schedule';
import type { MinuteRange, ScheduleDay } from '../lib/schedule-types';
import { AppointmentButton } from './appointment-button';
import { HIDDEN_STATE_TEXT } from './describe-entry';
import {
  BLOCK_LABELS,
  ENTRY_STATE_CLASSES,
  getGridPosition,
  HATCHED_CLASSES,
} from './entry-styles';
import { NowMarker } from './now-marker';
import { SpokenSpace } from '@/shared/ui/spoken-space';

/**
 * Today's schedule on an hour grid (tablet and up): appointments at their times, breaks and
 * closed time, and the "now" line. Each appointment opens the side sheet.
 */
export function DayTimeline({
  day,
  grid,
  nowMinute,
  nowTime,
}: {
  day: ScheduleDay;
  grid: MinuteRange;
  /** Minutes since midnight when the day is today, else null. */
  nowMinute: number | null;
  nowTime: string;
}) {
  const hours: number[] = [];
  for (let minute = grid.startMinute; minute <= grid.endMinute; minute += 60) hours.push(minute);
  const isNowVisible =
    nowMinute !== null && nowMinute >= grid.startMinute && nowMinute <= grid.endMinute;

  return (
    <div
      className="relative my-3 grid grid-cols-[4rem_1fr] [--hour:6rem]"
      style={{ height: `calc(${(grid.endMinute - grid.startMinute) / 60} * var(--hour))` }}
    >
      {/* Hour lines and labels. */}
      <div aria-hidden className="col-span-2 col-start-1 row-start-1">
        {hours.map((minute) => (
          <div
            key={minute}
            className="absolute inset-x-0 flex items-start gap-3"
            style={{ top: getGridPosition(minute, minute, grid.startMinute).top }}
          >
            <span className="w-13 -translate-y-1/2 text-sm text-muted-fg tabular-nums">
              {formatMinute(minute)}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
        ))}
      </div>

      <ol className="relative col-start-2 row-start-1" aria-label="Appointments">
        {day.blocks
          .filter((block) => block.kind !== 'closed')
          .map((block) => (
            <li
              key={`${block.kind}-${block.startMinute}`}
              aria-hidden
              className={cn(
                'absolute inset-x-0 flex items-center justify-center gap-2 rounded-md text-sm',
                block.kind === 'break'
                  ? 'bg-accent-50 text-accent-700'
                  : cn(HATCHED_CLASSES, 'text-muted-fg'),
              )}
              style={getGridPosition(block.startMinute, block.endMinute, grid.startMinute)}
            >
              {block.kind === 'break' && <Coffee strokeWidth={1.75} className="size-4" />}
              {block.kind === 'break' ? 'Lunch break · no bookings' : BLOCK_LABELS[block.kind]}
            </li>
          ))}
        {day.entries.map((entry) => (
          <li
            key={entry.id}
            className="absolute inset-x-0 p-0.5"
            style={getGridPosition(entry.startMinute, entry.endMinute, grid.startMinute)}
          >
            <AppointmentButton
              appointmentId={entry.id}
              className={cn(
                'flex size-full cursor-pointer items-center gap-3 rounded-md px-4 text-left text-sm',
                'transition-[filter] duration-(--duration-fast) hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
                ENTRY_STATE_CLASSES[entry.state],
              )}
            >
              <span className="tabular-nums">{entry.time}</span>
              <SpokenSpace />
              <span className="truncate font-medium">{entry.patientName}</span>
              <SpokenSpace />
              {entry.reason && (
                <span
                  className={cn(
                    'truncate',
                    entry.state === 'next' ? 'text-on-brand/85' : 'text-muted-fg',
                  )}
                >
                  · {entry.reason}
                </span>
              )}
              <span className="sr-only">{HIDDEN_STATE_TEXT[entry.state]}</span>
              <span className="ml-auto flex shrink-0 items-center">
                {entry.state === 'done' && (
                  <Check aria-hidden strokeWidth={1.75} className="size-4" />
                )}
                {entry.state === 'next' && (
                  <>
                    <SpokenSpace />
                    <span className="rounded-full bg-accent-400 px-2 py-0.5 text-xs font-medium text-on-accent">
                      Next
                    </span>
                  </>
                )}
              </span>
            </AppointmentButton>
          </li>
        ))}
      </ol>

      {isNowVisible && (
        <NowMarker
          time={nowTime}
          className="absolute inset-x-0 -translate-y-1/2"
          style={{ top: getGridPosition(nowMinute, nowMinute, grid.startMinute).top }}
        />
      )}
    </div>
  );
}
