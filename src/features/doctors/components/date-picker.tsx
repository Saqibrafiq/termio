'use client';

import { cn } from '@/shared/lib/cn';
import { Calendar } from '@/shared/ui/calendar';
import { getTomorrow, type DateRange } from '../lib/date-options';
import { ANY_TIME, THIS_WEEK } from '../lib/when-value';

export type DatePickerProps = {
  /** "" for any date, "this-week", or an ISO date. */
  value: string;
  onValueChange: (value: string) => void;
  range: DateRange;
  /** Offer "This week" as a quick choice (the hero search); elsewhere it is its own switch. */
  includeThisWeek?: boolean;
  /** Accessible name of the calendar grid. */
  label?: string;
  className?: string;
};

/** Quick choices for the common cases above a month calendar for any other day. */
export function DatePicker({
  value,
  onValueChange,
  range,
  includeThisWeek = false,
  label = 'Available on',
  className,
}: DatePickerProps) {
  const quickChoices = [
    { value: ANY_TIME, label: 'Any date' },
    { value: range.today, label: 'Today' },
    { value: getTomorrow(range.today), label: 'Tomorrow' },
    ...(includeThisWeek ? [{ value: THIS_WEEK, label: 'This week' }] : []),
  ];
  const isDate = value !== ANY_TIME && value !== THIS_WEEK;

  return (
    <div className={cn('grid gap-4', className)}>
      <div className="flex flex-wrap gap-2">
        {quickChoices.map((choice) => {
          const isSelected = choice.value === value;
          return (
            <button
              key={choice.label}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onValueChange(choice.value)}
              className={cn(
                'inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm',
                'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
                isSelected
                  ? 'border-brand-600 bg-brand-600 font-medium text-on-brand'
                  : 'border-border bg-surface-raised text-fg hover:border-brand-500',
              )}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
      <Calendar
        label={label}
        value={isDate ? value : null}
        onValueChange={onValueChange}
        today={range.today}
        min={range.today}
        max={range.lastDay}
      />
    </div>
  );
}
