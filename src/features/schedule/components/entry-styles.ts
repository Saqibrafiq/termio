import type { ScheduleBlock, ScheduleEntryState } from '../lib/schedule-types';

/** Appointment colours by state: done is muted, next is filled, upcoming carries a brand bar. */
export const ENTRY_STATE_CLASSES: Record<ScheduleEntryState, string> = {
  done: 'bg-surface-2 text-muted-fg',
  next: 'bg-brand-600 text-on-brand shadow-soft',
  upcoming: 'bg-brand-50 text-fg shadow-[inset_3px_0_0_var(--brand-600)]',
  cancelled: 'bg-surface-2 text-muted-fg line-through',
};

/** Diagonal hatching for times that can't be booked. */
export const HATCHED_CLASSES =
  'bg-surface-2 bg-[repeating-linear-gradient(135deg,var(--border)_0_1px,transparent_1px_12px)]';

export const BLOCK_LABELS: Record<ScheduleBlock['kind'], string> = {
  break: 'Break',
  closed: 'Closed',
  'time-off': 'Time off',
};

/** Places something on a day grid that starts at `gridStart`, in minutes; `--hour` is one hour. */
export function getGridPosition(startMinute: number, endMinute: number, gridStart: number) {
  return {
    top: `calc(${(startMinute - gridStart) / 60} * var(--hour))`,
    height: `calc(${(endMinute - startMinute) / 60} * var(--hour))`,
  };
}
