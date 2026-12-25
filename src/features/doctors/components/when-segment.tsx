'use client';

import { CalendarDays } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { useLazyPopup } from '@/shared/ui/use-lazy-popup';
import { getDateLabel, type DateRange } from '../lib/date-label';
import { ANY_TIME, THIS_WEEK } from '../lib/when-value';
import { SpokenSpace } from '@/shared/ui/spoken-space';

const loadPopover = () => import('./when-popover');
const WhenPopover = lazy(loadPopover);

/** Shared by the segments of the hero search bar. */
export const segmentClasses = cn(
  'flex min-w-0 flex-1 items-center gap-3 rounded-full px-4 py-2',
  '[&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-brand-700',
);

function getWhenLabel(value: string, range: DateRange): string {
  if (value === ANY_TIME) return 'Any date';
  if (value === THIS_WEEK) return 'This week';
  return getDateLabel(value, range);
}

/**
 * "When": a button that opens quick choices and a calendar. The choice waits in a hidden field
 * for the Search button, like the other segments.
 */
export function WhenSegment({ initialValue, range }: { initialValue: string; range: DateRange }) {
  const [value, setValue] = useState(initialValue);
  const { buttonProps, hasOpened, popup } = useLazyPopup('dialog', loadPopover);

  return (
    <>
      <input type="hidden" name="date" value={value} />
      <button
        {...buttonProps}
        className={cn(
          segmentClasses,
          'cursor-pointer text-left hover:bg-surface-2 max-md:hidden',
          'focus-visible:outline-2 focus-visible:outline-brand-600 data-popup-open:bg-surface-2',
        )}
      >
        <CalendarDays aria-hidden strokeWidth={1.75} />
        <span className="grid min-w-0 flex-1">
          <span className="text-xs font-medium text-fg">When</span>
          <SpokenSpace />
          <span className="truncate text-base text-fg">{getWhenLabel(value, range)}</span>
        </span>
      </button>
      {hasOpened && (
        <Suspense>
          <WhenPopover popup={popup} value={value} onValueChange={setValue} range={range} />
        </Suspense>
      )}
    </>
  );
}
