'use client';

import { CalendarDays, ChevronDown } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { formatShortDate } from '@/shared/lib/format-date-time';
import { Calendar } from '@/shared/ui/calendar';
import { fieldControlClasses } from '@/shared/ui/field-styles';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';

/** A labelled date button that opens a month calendar, as in the time off design. */
export function DateField({
  label,
  value,
  onValueChange,
  today,
  min,
  max,
  isInvalid = false,
  describedBy,
}: {
  label: string;
  /** ISO date, or "" for none yet. */
  value: string;
  onValueChange: (value: string) => void;
  today: string;
  min: string;
  max: string;
  isInvalid?: boolean;
  describedBy?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const valueId = useId();
  return (
    <div className="grid min-w-0 gap-2">
      <span id={labelId} className="text-sm text-muted-fg">
        {label}
      </span>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger
          aria-labelledby={`${labelId} ${valueId}`}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          className={cn(
            fieldControlClasses,
            'flex h-11 w-full min-w-0 cursor-pointer items-center gap-3 px-4 text-left data-popup-open:border-brand-600',
          )}
        >
          <CalendarDays aria-hidden strokeWidth={1.75} className="size-5 shrink-0 text-muted-fg" />
          <span id={valueId} className={cn('min-w-0 flex-1 truncate', !value && 'text-muted-fg')}>
            {value ? formatShortDate(value) : 'Choose a day'}
          </span>
          <ChevronDown aria-hidden strokeWidth={1.75} className="size-5 shrink-0 text-muted-fg" />
        </PopoverTrigger>
        <PopoverContent
          ref={popupRef}
          aria-label={label}
          className="w-80"
          // Start on the chosen day (or today), so the arrow keys work at once.
          initialFocus={() =>
            popupRef.current?.querySelector<HTMLElement>('[data-date][tabindex="0"]') ?? true
          }
        >
          <Calendar
            label={label}
            value={value || null}
            today={today}
            min={min}
            max={max}
            onValueChange={(next) => {
              onValueChange(next);
              setIsOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
