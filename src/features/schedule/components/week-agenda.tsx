import { Coffee } from 'lucide-react';
import { Badge } from '@/shared/ui/badge';
import { formatShortDate } from '@/shared/lib/format-date-time';
import type { ScheduleDay } from '../lib/schedule-types';
import { AgendaList } from './agenda-list';

type DayGroup = { days: ScheduleDay[]; isClosed: boolean };

/** Consecutive closed days without appointments share one line ("Sat 16 – Sun 17"). */
function groupDays(days: ScheduleDay[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const day of days) {
    const isClosed = day.openRanges.length === 0 && day.entries.length === 0;
    const previous = groups.at(-1);
    if (isClosed && previous?.isClosed) previous.days.push(day);
    else groups.push({ days: [day], isClosed });
  }
  return groups;
}

function describeDaySummary(day: ScheduleDay): string {
  const count = `${day.entries.length} ${day.entries.length === 1 ? 'appointment' : 'appointments'}`;
  if (day.isAway) return `${count} · time off`;
  return count;
}

/**
 * The week as a list of days (phones), as in the Week (mobile agenda) design. On the current
 * week, days before today are left out.
 */
export function WeekAgenda({
  days,
  today,
  nowMinute,
  nowTime,
}: {
  days: ScheduleDay[];
  today: string;
  nowMinute: number;
  nowTime: string;
}) {
  const visible = days.some((day) => day.date === today)
    ? days.filter((day) => day.date >= today)
    : days;
  return (
    <div className="grid gap-8">
      {groupDays(visible).map((group) => {
        const first = group.days[0];
        const last = group.days.at(-1);
        if (!first || !last) return null;
        const label =
          first === last
            ? formatShortDate(first.date)
            : `${formatShortDate(first.date)} – ${formatShortDate(last.date)}`;
        const isToday = first.date === today;
        return (
          <section key={first.date} aria-label={label} className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 font-sans text-xl font-medium">
                <span className={isToday ? 'text-brand-700' : undefined}>{label}</span>
                {isToday && <Badge tone="brand">Today</Badge>}
              </h2>
              <p className="text-sm text-muted-fg">
                {group.isClosed ? 'Closed' : describeDaySummary(first)}
              </p>
            </div>
            {group.isClosed ? (
              <p className="flex items-center gap-3 rounded-lg bg-surface-2 px-4 py-4 text-muted-fg">
                <Coffee aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />
                Practice closed
              </p>
            ) : first.entries.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-4 py-4 text-muted-fg">
                {first.isAway ? 'Time off: no appointments' : 'No appointments booked yet'}
              </p>
            ) : (
              <AgendaList
                day={first}
                dateLabel={formatShortDate(first.date)}
                nowMinute={isToday ? nowMinute : null}
                nowTime={nowTime}
              />
            )}
          </section>
        );
      })}
    </div>
  );
}
