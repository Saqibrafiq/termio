'use client';

import { CalendarDays } from 'lucide-react';
import { lazy, Suspense, useState, type ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { DESKTOP_QUERY, useMediaQuery } from '@/shared/lib/use-media-query';
import { getDateLabel, type DateRange } from '../lib/date-label';
import { ANY_TIME, THIS_WEEK } from '../lib/when-value';

const WhenPopover = lazy(() => import('./when-popover'));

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

/** The "When" button's look, shared by the button before and after the calendar loads. */
export function getWhenButtonProps(value: string, range: DateRange) {
  return {
    className: cn(
      segmentClasses,
      'cursor-pointer text-left hover:bg-surface-2 max-md:hidden',
      'focus-visible:outline-2 focus-visible:outline-brand-600 data-popup-open:bg-surface-2',
    ),
    children: (
      <>
        <CalendarDays aria-hidden strokeWidth={1.75} />
        <span className="grid min-w-0 flex-1">
          <span className="text-xs font-medium text-fg">When</span>{' '}
          <span className="truncate text-base text-fg">{getWhenLabel(value, range)}</span>
        </span>
      </>
    ),
  } satisfies ComponentProps<'button'>;
}

/**
 * "When": a button that opens quick choices and a calendar. The choice waits in a hidden field
 * for the Search button, like the other segments. Phones hide the button (the filter sheet has
 * the calendar) and never load the popover.
 */
export function WhenSegment({ initialValue, range }: { initialValue: string; range: DateRange }) {
  const [value, setValue] = useState(initialValue);
  const [isOpenRequested, setIsOpenRequested] = useState(false);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const placeholder = (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => setIsOpenRequested(true)}
      {...getWhenButtonProps(value, range)}
    />
  );

  return (
    <>
      <input type="hidden" name="date" value={value} />
      {isDesktop ? (
        <Suspense fallback={placeholder}>
          <WhenPopover
            value={value}
            onValueChange={setValue}
            range={range}
            defaultOpen={isOpenRequested}
          />
        </Suspense>
      ) : (
        placeholder
      )}
    </>
  );
}
