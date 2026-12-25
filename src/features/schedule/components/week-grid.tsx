import { Temporal } from 'temporal-polyfill';
import { cn } from '@/shared/lib/cn';
import { formatLongDate } from '@/shared/lib/format-date-time';
import { formatMinute } from '../lib/build-schedule';
import { getShortPatientName } from '../lib/describe-schedule';
import type { Schedule } from '../lib/build-schedule';
import { AppointmentButton } from './appointment-button';
import { STATE_TEXT } from './describe-entry';
import {
  BLOCK_LABELS,
  ENTRY_STATE_CLASSES,
  getGridPosition,
  HATCHED_CLASSES,
} from './entry-styles';
import { SpokenSpace } from '@/shared/ui/spoken-space';

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * The week as seven columns on an hour grid (large screens), as in the Week design: booked
 * times, breaks and closed time hatched, today's date filled, and the "now" line on today.
 */
export function WeekGrid({
  schedule,
  today,
  nowMinute,
}: {
  schedule: Schedule;
  today: string;
  nowMinute: number;
}) {
  const { days, grid } = schedule;
  const hours: number[] = [];
  for (let minute = grid.startMinute; minute <= grid.endMinute; minute += 60) hours.push(minute);
  const height = `calc(${(grid.endMinute - grid.startMinute) / 60} * var(--hour))`;

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface-raised p-6 shadow-soft">
      <div className="min-w-200 [--hour:5rem]">
        {/* Each day below is a region named with its full date. */}
        <div aria-hidden className="grid grid-cols-[4rem_repeat(7,1fr)] pb-4">
          <span />
          {days.map((day) => {
            const date = Temporal.PlainDate.from(day.date);
            const isToday = day.date === today;
            return (
              <p key={day.date} className="grid justify-items-center gap-1 text-center">
                <span
                  className={cn('text-sm uppercase', isToday ? 'text-brand-700' : 'text-muted-fg')}
                >
                  {WEEKDAY_SHORT[date.dayOfWeek - 1]}
                </span>
                <span
                  className={cn(
                    'grid size-10 place-items-center rounded-full text-xl tabular-nums',
                    isToday ? 'bg-brand-600 text-on-brand' : 'text-fg',
                  )}
                >
                  {date.day}
                </span>
              </p>
            );
          })}
        </div>

        <div className="relative my-2 grid grid-cols-[4rem_repeat(7,1fr)]" style={{ height }}>
          <div aria-hidden className="col-span-8 col-start-1 row-start-1">
            {hours.map((minute) => (
              <div
                key={minute}
                className="absolute inset-x-0 flex items-start"
                style={{ top: getGridPosition(minute, minute, grid.startMinute).top }}
              >
                <span className="w-16 -translate-y-1/2 text-sm text-muted-fg tabular-nums">
                  {formatMinute(minute)}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
            ))}
          </div>

          {days.map((day, index) => {
            const dateLabel = formatLongDate(day.date);
            const isToday = day.date === today;
            return (
              <section
                key={day.date}
                aria-label={dateLabel}
                className="relative row-start-1 border-l border-border"
                style={{ gridColumnStart: index + 2 }}
              >
                {day.blocks.map((block) => (
                  <div
                    key={`${block.kind}-${block.startMinute}`}
                    aria-hidden
                    className={cn(
                      'absolute inset-x-1 rounded-sm border border-dashed border-border px-2 py-1 text-sm text-muted-fg',
                      HATCHED_CLASSES,
                    )}
                    style={getGridPosition(block.startMinute, block.endMinute, grid.startMinute)}
                  >
                    {BLOCK_LABELS[block.kind]}
                  </div>
                ))}
                <ol aria-label={`Appointments on ${dateLabel}`}>
                  {day.entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="absolute inset-x-1 py-px"
                      style={getGridPosition(entry.startMinute, entry.endMinute, grid.startMinute)}
                    >
                      <AppointmentButton
                        appointmentId={entry.id}
                        className={cn(
                          'flex size-full cursor-pointer items-center gap-1.5 overflow-hidden rounded-sm px-2 text-left text-sm whitespace-nowrap',
                          'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600',
                          ENTRY_STATE_CLASSES[entry.state],
                        )}
                      >
                        <span className="sr-only">{dateLabel} </span>
                        <span className="tabular-nums">{entry.time}</span>
                        <SpokenSpace />
                        <span className="truncate">{getShortPatientName(entry.patientName)}</span>
                        <span className="sr-only">{STATE_TEXT[entry.state]}</span>
                      </AppointmentButton>
                    </li>
                  ))}
                </ol>
                {isToday && nowMinute >= grid.startMinute && nowMinute <= grid.endMinute && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-x-0 flex -translate-y-1/2 items-center"
                    style={{ top: getGridPosition(nowMinute, nowMinute, grid.startMinute).top }}
                  >
                    <span className="-ml-1.5 size-3 rounded-full bg-accent-400" />
                    <span className="h-0.5 flex-1 bg-accent-400" />
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
