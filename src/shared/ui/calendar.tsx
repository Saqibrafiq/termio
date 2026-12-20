'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Temporal } from 'temporal-polyfill';
import {
  clampDate,
  getKeyTargetDate,
  getMonthWeeks,
  isCalendarKey,
} from '@/shared/lib/calendar-month';
import { cn } from '@/shared/lib/cn';
import { formatLongDate, formatMonthYear } from '@/shared/lib/format-date-time';
import { IconButton } from './icon-button';

const WEEKDAYS = [
  ['Mo', 'Monday'],
  ['Tu', 'Tuesday'],
  ['We', 'Wednesday'],
  ['Th', 'Thursday'],
  ['Fr', 'Friday'],
  ['Sa', 'Saturday'],
  ['Su', 'Sunday'],
] as const;

export type CalendarProps = {
  /** Accessible name of the date grid, e.g. "Available on". */
  label: string;
  /** The chosen ISO date, or null for none. */
  value: string | null;
  onValueChange: (value: string) => void;
  /** Today's ISO date; marked with a ring. */
  today: string;
  /** First and last choosable ISO dates (inclusive). Days outside are shown but disabled. */
  min: string;
  max: string;
  className?: string;
};

/**
 * A month calendar, as in the date picker design. Keys follow the WAI-ARIA date picker: arrows
 * move by day and week, Home/End to the week's ends, Page Up/Down by month
 * (with Shift, by year), Enter or Space chooses.
 */
export function Calendar({
  label,
  value,
  onValueChange,
  today,
  min,
  max,
  className,
}: CalendarProps) {
  const minDate = Temporal.PlainDate.from(min);
  const maxDate = Temporal.PlainDate.from(max);
  const [focusedDate, setFocusedDate] = useState(() =>
    clampDate(Temporal.PlainDate.from(value ?? today), minDate, maxDate),
  );
  const month = focusedDate.toPlainYearMonth();
  const gridRef = useRef<HTMLTableElement>(null);
  const shouldMoveFocus = useRef(false);

  useEffect(() => {
    if (!shouldMoveFocus.current) return;
    shouldMoveFocus.current = false;
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${focusedDate.toString()}"]`)
      ?.focus();
  }, [focusedDate]);

  function showMonth(offset: number) {
    setFocusedDate(clampDate(focusedDate.add({ months: offset }), minDate, maxDate));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!isCalendarKey(event.key)) return;
    event.preventDefault();
    const target = getKeyTargetDate(focusedDate, event.key, { isShiftPressed: event.shiftKey });
    shouldMoveFocus.current = true;
    setFocusedDate(clampDate(target, minDate, maxDate));
  }

  const monthLabel = formatMonthYear(month.toString());
  const isFirstMonth = Temporal.PlainYearMonth.compare(month, minDate.toPlainYearMonth()) <= 0;
  const isLastMonth = Temporal.PlainYearMonth.compare(month, maxDate.toPlainYearMonth()) >= 0;

  return (
    <div className={cn('grid gap-3', className)}>
      <div className="flex items-center justify-between gap-2">
        <IconButton
          variant="ghost"
          label="Previous month"
          icon={<ChevronLeft strokeWidth={2} />}
          disabled={isFirstMonth}
          onClick={() => showMonth(-1)}
        />
        <p aria-live="polite" className="text-base font-medium text-fg">
          {monthLabel}
        </p>
        <IconButton
          variant="ghost"
          label="Next month"
          icon={<ChevronRight strokeWidth={2} />}
          disabled={isLastMonth}
          onClick={() => showMonth(1)}
        />
      </div>
      {/* A table of day buttons; the arrow keys move between them (roving tab stop). */}
      <table
        ref={gridRef}
        aria-label={`${label}, ${monthLabel}`}
        className="w-full border-collapse text-center"
      >
        <thead>
          <tr>
            {WEEKDAYS.map(([short, long]) => (
              <th key={long} scope="col" className="pb-2 text-xs font-medium text-muted-fg">
                <span aria-hidden>{short}</span>
                <span className="sr-only">{long}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {getMonthWeeks(month).map((week) => (
            <tr key={week.find((date) => date !== null)?.toString()}>
              {week.map((date, index) => {
                if (date === null) return <td key={`blank-${index}`} aria-hidden />;
                const iso = date.toString();
                const isDisabled =
                  Temporal.PlainDate.compare(date, minDate) < 0 ||
                  Temporal.PlainDate.compare(date, maxDate) > 0;
                const isSelected = iso === value;
                return (
                  <td key={iso} className="p-0.5">
                    <button
                      type="button"
                      data-date={iso}
                      tabIndex={date.equals(focusedDate) ? 0 : -1}
                      aria-label={formatLongDate(iso)}
                      aria-pressed={isSelected}
                      aria-current={iso === today ? 'date' : undefined}
                      aria-disabled={isDisabled || undefined}
                      onKeyDown={handleKeyDown}
                      onClick={() => {
                        setFocusedDate(date);
                        if (!isDisabled) onValueChange(iso);
                      }}
                      className={cn(
                        'mx-auto grid size-10 place-items-center rounded-full text-sm tabular-nums',
                        'transition-[background-color,color] duration-(--duration-fast) ease-(--ease-out)',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
                        isSelected
                          ? 'bg-brand-600 font-medium text-on-brand'
                          : isDisabled
                            ? 'cursor-not-allowed text-muted-fg/50'
                            : 'cursor-pointer text-fg hover:bg-brand-50 hover:text-brand-700',
                        iso === today && !isSelected && 'ring-1 ring-brand-600 ring-inset',
                      )}
                    >
                      {date.day}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
