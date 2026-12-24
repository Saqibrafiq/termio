'use client';

import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import * as m from 'motion/react-m';
import { useId } from 'react';
import { Temporal } from 'temporal-polyfill';
import { cn } from '@/shared/lib/cn';
import {
  formatLongDate,
  formatMonthYear,
  formatTime,
  formatTimeZoneCity,
} from '@/shared/lib/format-date-time';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { IconButton } from '@/shared/ui/icon-button';
import { SPRING_SNAPPY } from '@/shared/ui/motion/tokens';
import { Skeleton } from '@/shared/ui/skeleton';
import { timeChipVariants } from '@/shared/ui/time-chip';
import type { SlotPickerDay, SlotPickerTime } from '@/shared/lib/picker-week';

export type SlotPickerStatus = 'ready' | 'loading' | 'error';

export type SlotPickerProps = {
  /** The seven days of the shown week, Monday first. */
  days: readonly SlotPickerDay[];
  /** The Monday of the shown week (ISO date), for the month label while loading. */
  weekStart: string;
  /** The doctor's IANA time zone; times are shown in it. */
  timeZone: string;
  selectedDate: string | null;
  selectedSlot: string | null;
  onDateChange: (date: string) => void;
  onSlotChange: (start: string) => void;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  status?: SlotPickerStatus;
  onRetry?: () => void;
  className?: string;
};

const WEEK_LENGTH = 7;

/** Bordered circles on larger screens, plain chevrons on phones where the strip needs the room. */
const weekArrowClasses = 'max-sm:size-8 max-sm:border-transparent max-sm:bg-transparent';

function formatWeekday(isoDate: string, weekday: 'short' | 'narrow' = 'short'): string {
  return new Intl.DateTimeFormat('en-GB', { weekday, timeZone: 'UTC' }).format(
    new Date(`${isoDate}T12:00:00Z`),
  );
}

function countFreeTimes(day: SlotPickerDay): number {
  return day.slots.filter((slot) => !slot.isTaken).length;
}

function formatSlotTime(slot: SlotPickerTime, timeZone: string): string {
  return formatTime(Temporal.Instant.from(slot.start), timeZone);
}

function DayStrip({
  days,
  selectedDate,
  onDateChange,
}: Pick<SlotPickerProps, 'days' | 'selectedDate' | 'onDateChange'>) {
  return (
    <RadioGroup
      aria-label="Day"
      value={selectedDate ?? ''}
      onValueChange={(value) => {
        if (typeof value === 'string') onDateChange(value);
      }}
      className="@container grid min-w-0 flex-1 grid-cols-7 gap-0.5 sm:gap-1"
    >
      {days.map((day) => {
        const freeCount = countFreeTimes(day);
        const isClosed = freeCount === 0;
        return (
          <Radio.Root
            key={day.date}
            value={day.date}
            disabled={isClosed}
            aria-label={`${formatLongDate(day.date)}, ${isClosed ? 'no free times' : `${freeCount} free ${freeCount === 1 ? 'time' : 'times'}`}`}
            className={cn(
              'grid h-18 min-w-0 cursor-pointer place-items-center content-center gap-0.5 rounded-full border text-sm sm:h-20',
              'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
              'border-border bg-surface-raised text-fg hover:border-brand-500',
              'data-checked:border-brand-600 data-checked:bg-brand-600 data-checked:text-on-brand',
              'data-disabled:cursor-not-allowed data-disabled:border-transparent data-disabled:bg-transparent data-disabled:text-muted-fg/60',
            )}
          >
            {/* "Mon" needs about 30px; on the narrowest phones the strip shows "M". */}
            <span aria-hidden className="text-xs max-sm:tracking-tight @max-[13rem]:hidden">
              {formatWeekday(day.date)}
            </span>
            <span aria-hidden className="hidden text-xs @max-[13rem]:inline">
              {formatWeekday(day.date, 'narrow')}
            </span>
            <span
              aria-hidden
              className="text-base leading-tight font-medium tabular-nums sm:text-lg"
            >
              {Number(day.date.slice(8))}
            </span>
            <span
              aria-hidden
              className={cn(
                'size-1 rounded-full bg-current',
                isClosed ? 'invisible' : 'text-brand-600 in-data-checked:text-on-brand',
              )}
            />
          </Radio.Root>
        );
      })}
    </RadioGroup>
  );
}

function TimeChips({
  day,
  timeZone,
  selectedSlot,
  onSlotChange,
}: {
  day: SlotPickerDay;
  timeZone: string;
  selectedSlot: string | null;
  onSlotChange: (start: string) => void;
}) {
  const indicatorId = useId();
  const longDate = formatLongDate(day.date);
  return (
    <RadioGroup
      aria-label={`Times on ${longDate}`}
      value={selectedSlot ?? ''}
      onValueChange={(value) => {
        if (typeof value === 'string') onSlotChange(value);
      }}
      className="grid grid-cols-4 gap-2 sm:grid-cols-5"
    >
      {day.slots.map((slot) => {
        const start = formatSlotTime(slot, timeZone);
        const end = formatTime(Temporal.Instant.from(slot.end), timeZone);
        return (
          <Radio.Root
            key={slot.start}
            value={slot.start}
            disabled={slot.isTaken}
            aria-label={`${longDate}, ${start} to ${end}${slot.isTaken ? ', taken' : ''}`}
            className={cn(
              timeChipVariants(),
              'relative isolate w-full min-w-0 px-2',
              // The selected fill is the sliding pill below, not the chip's own background.
              'aria-checked:border-transparent aria-checked:bg-transparent',
              'data-disabled:cursor-not-allowed data-disabled:bg-surface-2 data-disabled:text-muted-fg data-disabled:hover:border-transparent data-disabled:active:scale-100',
            )}
            render={(radioProps, state) => (
              <span {...radioProps}>
                {state.checked && (
                  <m.span
                    aria-hidden
                    layoutId={indicatorId}
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 -z-10 rounded-full bg-brand-600"
                  />
                )}
                {radioProps.children}
              </span>
            )}
          >
            <span aria-hidden>{start}</span>
          </Radio.Root>
        );
      })}
    </RadioGroup>
  );
}

function TimeChipsSkeleton() {
  return (
    <div aria-hidden className="grid gap-3">
      <Skeleton className="h-6 w-44" />
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {Array.from({ length: 10 }, (_, index) => (
          <Skeleton key={index} className="h-10 rounded-full" />
        ))}
      </div>
    </div>
  );
}

/**
 * The signature slot picker (PLAN §6.3): a week strip of days and the chosen day's times.
 * Both are radio groups, so arrow keys move between options and skip days without free times
 * and taken times; Home and End jump to the ends.
 */
export function SlotPicker({
  days,
  weekStart,
  timeZone,
  selectedDate,
  selectedSlot,
  onDateChange,
  onSlotChange,
  onPreviousWeek,
  onNextWeek,
  canGoBack,
  canGoForward,
  status = 'ready',
  onRetry,
  className,
}: SlotPickerProps) {
  const selectedDay = days.find((day) => day.date === selectedDate) ?? null;
  const monthSource = selectedDay?.date ?? weekStart;
  const hasFreeTimes = days.some((day) => countFreeTimes(day) > 0);

  return (
    <div className={cn('grid gap-4', className)} aria-busy={status === 'loading'}>
      <p className="text-sm font-medium text-muted-fg">
        {formatMonthYear(monthSource.slice(0, 7))}
      </p>
      <div className="flex items-center gap-1 sm:gap-2">
        <IconButton
          label="Previous week"
          className={weekArrowClasses}
          icon={<ChevronLeft strokeWidth={2} />}
          disabled={!canGoBack || status === 'loading'}
          onClick={onPreviousWeek}
        />
        {status === 'ready' ? (
          <DayStrip days={days} selectedDate={selectedDate} onDateChange={onDateChange} />
        ) : (
          <div className="grid min-w-0 flex-1 grid-cols-7 gap-0.5 sm:gap-1">
            {Array.from({ length: WEEK_LENGTH }, (_, index) => (
              <Skeleton key={index} className="h-18 rounded-full sm:h-20" />
            ))}
          </div>
        )}
        <IconButton
          label="Next week"
          className={weekArrowClasses}
          icon={<ChevronRight strokeWidth={2} />}
          disabled={!canGoForward || status === 'loading'}
          onClick={onNextWeek}
        />
      </div>

      {status === 'loading' && <TimeChipsSkeleton />}

      {status === 'error' && (
        <Alert tone="danger" title="Free times couldn’t be loaded" announce="polite">
          <p>Check your connection and try again.</p>
          {onRetry && (
            <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
              Try again
            </Button>
          )}
        </Alert>
      )}

      {status === 'ready' && !hasFreeTimes && (
        <div className="grid justify-items-start gap-3 rounded-md border border-border p-4">
          <p className="text-sm text-muted-fg">No free times this week.</p>
          {canGoForward && (
            <Button variant="secondary" size="sm" onClick={onNextWeek}>
              Show next week
            </Button>
          )}
        </div>
      )}

      {status === 'ready' && selectedDay && (
        <div className="grid gap-3">
          <h3 className="font-sans text-base font-medium text-fg">
            {formatLongDate(selectedDay.date).replace(' ', ', ')}
          </h3>
          <TimeChips
            key={selectedDay.date}
            day={selectedDay}
            timeZone={timeZone}
            selectedSlot={selectedSlot}
            onSlotChange={onSlotChange}
          />
        </div>
      )}

      <p className="flex items-center gap-1.5 text-xs text-muted-fg">
        <Clock aria-hidden strokeWidth={1.75} className="size-4" />
        Times shown in {formatTimeZoneCity(timeZone)} time
      </p>
    </div>
  );
}
