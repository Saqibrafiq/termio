'use client';

import { LazyPopover } from '@/shared/ui/popover';
import type { LazyPopupState } from '@/shared/ui/use-lazy-popup';
import type { DateRange } from '../lib/date-label';
import { DatePicker } from './date-picker';

/** The quick choices and calendar of the "When" segment; loaded on first use. */
export default function WhenPopover({
  popup,
  value,
  onValueChange,
  range,
}: {
  popup: LazyPopupState;
  value: string;
  onValueChange: (value: string) => void;
  range: DateRange;
}) {
  return (
    <LazyPopover
      popup={popup}
      aria-label="Choose a date"
      align="end"
      sideOffset={12}
      className="w-88"
    >
      <DatePicker
        value={value}
        range={range}
        includeThisWeek
        onValueChange={(next) => {
          onValueChange(next);
          popup.onOpenChange(false);
        }}
      />
    </LazyPopover>
  );
}
