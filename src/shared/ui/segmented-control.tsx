'use client';

import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { cn } from '@/shared/lib/cn';

export type SegmentedControlOption<Value extends string> = { value: Value; label: string };

export type SegmentedControlProps<Value extends string> = {
  /** Accessible name of the group, for example "Sort by". */
  label: string;
  options: ReadonlyArray<SegmentedControlOption<Value>>;
  value?: Value;
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  /** Form field name, so the choice posts with a form. */
  name?: string;
  className?: string;
};

/**
 * A small set of mutually exclusive options shown side by side (radio group semantics:
 * arrow keys move between options). Built on Base UI.
 */
export function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  className,
}: SegmentedControlProps<Value>) {
  function handleValueChange(nextValue: unknown) {
    const option = options.find((candidate) => candidate.value === nextValue);
    if (option) onValueChange?.(option.value);
  }

  return (
    <RadioGroup
      aria-label={label}
      name={name}
      value={value}
      defaultValue={defaultValue}
      onValueChange={handleValueChange}
      className={cn(
        'inline-flex w-fit rounded-full border border-border bg-surface-2 p-1',
        className,
      )}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center rounded-full px-4 text-sm font-medium whitespace-nowrap text-muted-fg',
            'transition-[background-color,color,box-shadow] duration-(--duration-base) ease-(--ease-out)',
            'hover:text-fg data-checked:bg-surface-raised data-checked:text-fg data-checked:shadow-soft',
            'data-disabled:cursor-not-allowed data-disabled:opacity-45',
          )}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
