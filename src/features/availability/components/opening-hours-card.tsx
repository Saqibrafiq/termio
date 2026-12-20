import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { Card, CardTitle } from '@/shared/ui/card';
import type { OpeningHoursRow } from '../lib/opening-hours';

/**
 * Weekly hours as in the profile design: today's line highlighted, "Open now" while a range
 * is running, closed days muted.
 */
export function OpeningHoursCard({
  rows,
  today,
  isOpenNow,
}: {
  rows: readonly OpeningHoursRow[];
  /** ISO weekday of today in the doctor's time zone. */
  today: number;
  isOpenNow: boolean;
}) {
  return (
    <Card className="grid gap-3">
      <div className="flex items-center justify-between gap-4">
        <CardTitle className="text-2xl">Opening hours</CardTitle>
        {isOpenNow && <Badge tone="brand">Open now</Badge>}
      </div>
      <dl className="divide-y divide-border">
        {rows.map((row) => {
          const isToday = row.weekdays.includes(today);
          const isClosed = row.ranges.length === 0;
          return (
            <div
              key={row.label}
              className={cn(
                'flex flex-wrap justify-between gap-x-6 gap-y-1 py-3.5',
                isToday && 'font-medium text-brand-700',
              )}
            >
              <dt>
                {row.label}
                {isToday && <span className="sr-only"> (today)</span>}
              </dt>
              <dd className={cn('tabular-nums', isClosed && !isToday && 'text-muted-fg')}>
                {isClosed ? 'Closed' : row.ranges.join(' · ')}
              </dd>
            </div>
          );
        })}
      </dl>
    </Card>
  );
}
