'use client';

import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useId, useRef } from 'react';
import { cn } from '@/shared/lib/cn';
import { IconButton } from '@/shared/ui/icon-button';
import { Select } from '@/shared/ui/select';
import { Switch } from '@/shared/ui/switch';
import {
  getTimeOptions,
  MAX_RANGES_PER_DAY,
  suggestNextRange,
  WEEKDAY_NAMES,
  type DayHours,
  type HoursError,
  type HoursRange,
} from '../lib/availability-form';

/** Id of a time select, so the error summary can link to it. */
export function getHoursFieldId(weekday: number, rangeIndex: number | null, field: string | null) {
  return rangeIndex === null || field === null
    ? `hours-${weekday}`
    : `hours-${weekday}-${rangeIndex}-${field}`;
}

/**
 * One weekday: on/off switch and its time ranges. On phones the ranges fold away behind a
 * summary, as in the phone design; from tablets up they are always shown. Whether the name sits
 * beside the times or above them depends on the width of the list (a container query on the
 * weekly hours list), so the row fits in every column the page puts it in.
 */
export function DayHoursRow({
  day,
  errors,
  isExpanded,
  onExpandedChange,
  onChange,
}: {
  day: DayHours;
  errors: HoursError[];
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  onChange: (day: DayHours) => void;
}) {
  const panelId = useId();
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const name = WEEKDAY_NAMES[day.weekday - 1] ?? '';
  const dayError = errors.find((error) => error.rangeIndex === null);

  function updateRange(index: number, range: HoursRange) {
    onChange({ ...day, ranges: day.ranges.map((current, at) => (at === index ? range : current)) });
  }

  function handleRemoveRange(index: number) {
    onChange({ ...day, ranges: day.ranges.filter((_, at) => at !== index) });
    // The remove button is gone with its row; "Add hours" is always there after a removal.
    requestAnimationFrame(() => addButtonRef.current?.focus());
  }

  function handleOpenChange(isOpen: boolean) {
    const ranges = isOpen && day.ranges.length === 0 ? [suggestNextRange([])] : day.ranges;
    onChange({ ...day, isOpen, ranges });
    if (isOpen) onExpandedChange(true);
  }

  return (
    <li className="grid grid-cols-1 gap-4 border-b border-border py-5 @xl:grid-cols-[11rem_minmax(0,1fr)] @xl:gap-6">
      <div className="flex min-h-11 min-w-0 items-center gap-3 @xl:self-start">
        <Switch
          id={getHoursFieldId(day.weekday, null, null)}
          checked={day.isOpen}
          onCheckedChange={handleOpenChange}
          label={
            <>
              <span aria-hidden className="text-base md:hidden">
                {name.slice(0, 3)}
              </span>
              <span className="text-base max-md:sr-only">{name}</span>
            </>
          }
        />
        {day.isOpen ? (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-controls={panelId}
            onClick={() => onExpandedChange(!isExpanded)}
            className="ml-auto flex min-w-0 cursor-pointer items-center gap-2 rounded-sm py-2 text-right tabular-nums focus-visible:outline-2 focus-visible:outline-brand-600 md:hidden"
          >
            <span className="sr-only">{name} hours: </span>
            {!isExpanded && (
              <span className="flex min-w-0 flex-wrap justify-end gap-x-1.5">
                {day.ranges.map((range, index) => (
                  <span key={index} className="whitespace-nowrap">
                    {range.start}–{range.end}
                    {index < day.ranges.length - 1 && (
                      <>
                        <span aria-hidden> ·</span>
                        <span className="sr-only">, </span>
                      </>
                    )}
                  </span>
                ))}
              </span>
            )}
            {isExpanded ? (
              <ChevronDown
                aria-hidden
                strokeWidth={1.75}
                className="size-5 shrink-0 text-brand-700"
              />
            ) : (
              <ChevronRight
                aria-hidden
                strokeWidth={1.75}
                className="size-5 shrink-0 text-muted-fg"
              />
            )}
          </button>
        ) : (
          <span className="ml-auto text-muted-fg md:hidden">Unavailable</span>
        )}
      </div>

      <div id={panelId} className={cn('grid gap-3', !isExpanded && 'max-md:hidden')}>
        {day.isOpen ? (
          <>
            {day.ranges.map((range, index) => {
              const rangeErrors = errors.filter((error) => error.rangeIndex === index);
              const errorId = `${getHoursFieldId(day.weekday, index, 'error')}`;
              const hasError = rangeErrors.length > 0;
              const label = day.ranges.length > 1 ? `${name}, hours ${index + 1}` : name;
              return (
                <div key={index} className="grid gap-1.5">
                  <div className="flex items-center gap-1.5 @2xs:gap-2">
                    <Select
                      id={getHoursFieldId(day.weekday, index, 'start')}
                      aria-label={`${label}: from`}
                      aria-describedby={hasError ? errorId : undefined}
                      isInvalid={rangeErrors.some((error) => error.field === 'start')}
                      value={range.start}
                      onChange={(event) =>
                        updateRange(index, { ...range, start: event.target.value })
                      }
                      className="min-w-0 flex-1 @xl:w-32 @xl:flex-none @max-2xs:[&_select]:pr-8 @max-2xs:[&_select]:pl-3 @max-2xs:[&_svg]:right-2"
                    >
                      {getTimeOptions(range.start).map((time) => (
                        <option key={time}>{time}</option>
                      ))}
                    </Select>
                    <span aria-hidden className="text-muted-fg @max-2xs:hidden">
                      –
                    </span>
                    <Select
                      id={getHoursFieldId(day.weekday, index, 'end')}
                      aria-label={`${label}: until`}
                      aria-describedby={hasError ? errorId : undefined}
                      isInvalid={rangeErrors.some((error) => error.field === 'end')}
                      value={range.end}
                      onChange={(event) =>
                        updateRange(index, { ...range, end: event.target.value })
                      }
                      className="min-w-0 flex-1 @xl:w-32 @xl:flex-none @max-2xs:[&_select]:pr-8 @max-2xs:[&_select]:pl-3 @max-2xs:[&_svg]:right-2"
                    >
                      {getTimeOptions(range.end).map((time) => (
                        <option key={time}>{time}</option>
                      ))}
                    </Select>
                    <IconButton
                      variant="ghost"
                      label={`Remove ${range.start}–${range.end} on ${name}`}
                      icon={<Trash2 strokeWidth={1.75} />}
                      onClick={() => handleRemoveRange(index)}
                      className="size-10 shrink-0 @2xs:size-11 [&_svg]:size-5"
                    />
                  </div>
                  {hasError && (
                    <p id={errorId} className="text-sm text-danger-700">
                      {rangeErrors.map((error) => error.message).join(' ')}
                    </p>
                  )}
                </div>
              );
            })}
            {dayError && <p className="text-sm text-danger-700">{dayError.message}</p>}
            {day.ranges.length < MAX_RANGES_PER_DAY && (
              <button
                ref={addButtonRef}
                type="button"
                onClick={() =>
                  onChange({ ...day, ranges: [...day.ranges, suggestNextRange(day.ranges)] })
                }
                className="flex h-10 w-fit cursor-pointer items-center gap-2 rounded-sm px-3 font-medium text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <Plus aria-hidden strokeWidth={1.75} className="size-5" />
                Add hours<span className="sr-only"> on {name}</span>
              </button>
            )}
          </>
        ) : (
          <p className="flex min-h-11 items-center text-muted-fg max-md:hidden">Unavailable</p>
        )}
      </div>
    </li>
  );
}
