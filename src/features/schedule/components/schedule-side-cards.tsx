import { Temporal } from 'temporal-polyfill';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import { getBookedPercent } from '../lib/describe-schedule';
import type { ScheduleDay, ScheduleEntry } from '../lib/schedule-types';
import { AppointmentButton } from './appointment-button';

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function getWeekday(date: string): number {
  return Temporal.PlainDate.from(date).dayOfWeek - 1;
}

/** A big number with a label, as in the stat cards of the Today design. */
export function StatCard({
  value,
  label,
  detail,
}: {
  value: number;
  label: string;
  detail: string;
}) {
  return (
    <Card className="grid content-start gap-1 p-6">
      <p className="font-display text-4xl leading-none">{value}</p>
      <p className="mt-3 text-lg">{label}</p>
      <p className="text-sm text-muted-fg">{detail}</p>
    </Card>
  );
}

/** "3 free slots left · 11:20 · 14:20 · 15:40". */
export function FreeSlotsCard({ day }: { day: ScheduleDay }) {
  const count = day.freeTimes.length;
  return (
    <StatCard
      value={count}
      label={count === 1 ? 'free slot left' : 'free slots left'}
      detail={count === 0 ? 'Fully booked' : day.freeTimes.slice(0, 3).join(' · ')}
    />
  );
}

export function CancellationsCard({ days }: { days: ScheduleDay[] }) {
  const count = days.reduce((total, day) => total + day.cancelledCount, 0);
  return (
    <StatCard
      value={count}
      label={count === 1 ? 'cancellation' : 'cancellations'}
      detail="this week"
    />
  );
}

/** Booked share per open day of the week, today highlighted. */
export function ThisWeekCard({ days, today }: { days: ScheduleDay[]; today: string }) {
  const openDays = days.filter((day) => day.openRanges.length > 0 || day.entries.length > 0);
  const booked = days.reduce((total, day) => total + day.bookedCount, 0);
  const capacity = days.reduce((total, day) => total + Math.max(day.capacity, day.bookedCount), 0);
  return (
    <Card className="grid gap-6 p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-2xl">This week</h2>
        <p className="text-sm text-muted-fg">
          {booked} of {capacity} booked
        </p>
      </div>
      <ul className="flex justify-between gap-3">
        {openDays.map((day) => {
          const percent = getBookedPercent(day);
          const isToday = day.date === today;
          const weekday = getWeekday(day.date);
          return (
            <li
              key={day.date}
              className="grid flex-1 justify-items-center gap-2"
              aria-label={`${WEEKDAY_LONG[weekday]}: ${percent}% booked`}
            >
              <span
                aria-hidden
                className={cn('text-sm', isToday ? 'font-medium text-brand-700' : 'text-muted-fg')}
              >
                {percent}%
              </span>
              <span
                aria-hidden
                className="relative h-32 w-full max-w-14 overflow-hidden rounded-md bg-surface-2"
              >
                <span
                  className={cn(
                    'absolute inset-x-0 bottom-0 rounded-md',
                    isToday ? 'bg-brand-600' : 'bg-brand-100',
                  )}
                  style={{ height: `${percent}%` }}
                />
              </span>
              <span
                aria-hidden
                className={cn('text-sm', isToday ? 'font-medium text-brand-700' : 'text-muted-fg')}
              >
                {WEEKDAY_SHORT[weekday]}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** The appointments after the next one today. */
export function LaterTodayCard({ entries }: { entries: ScheduleEntry[] }) {
  return (
    <Card className="grid gap-5 p-6">
      <h2 className="text-2xl">Later today</h2>
      {entries.length === 0 ? (
        <p className="text-muted-fg">Nothing else booked today.</p>
      ) : (
        <ul className="grid gap-2">
          {entries.map((entry) => (
            <li key={entry.id}>
              <AppointmentButton
                appointmentId={entry.id}
                className="flex w-full cursor-pointer items-center gap-4 rounded-sm py-2 pr-1 pl-4 text-left shadow-[inset_3px_0_0_var(--brand-600)] hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-lg">{entry.patientName}</span>
                  {entry.reason && (
                    <span className="truncate text-sm text-muted-fg">{entry.reason}</span>
                  )}
                </span>
                <span className="text-brand-700 tabular-nums">{entry.time}</span>
              </AppointmentButton>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
