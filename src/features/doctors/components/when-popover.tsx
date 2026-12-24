'use client';

import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import type { DateRange } from '../lib/date-label';
import { DatePicker } from './date-picker';
import { getWhenButtonProps } from './when-segment';

/** The "When" button with its calendar, once loaded. */
export default function WhenPopover({
  value,
  onValueChange,
  range,
  defaultOpen,
}: {
  value: string;
  onValueChange: (value: string) => void;
  range: DateRange;
  /** The button was pressed while this was still loading. */
  defaultOpen: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger {...getWhenButtonProps(value, range)} />
      <PopoverContent aria-label="Choose a date" align="end" sideOffset={12} className="w-88">
        <DatePicker
          value={value}
          range={range}
          includeThisWeek
          onValueChange={(next) => {
            onValueChange(next);
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
