'use client';

import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export type CheckboxProps = Omit<BaseCheckbox.Root.Props, 'className' | 'children'> & {
  label: ReactNode;
  className?: string;
};

/** Checkbox with its label; the whole row is clickable. Built on Base UI. */
export function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-center gap-3 text-base text-fg',
        'has-data-disabled:cursor-not-allowed has-data-disabled:text-muted-fg/70',
        className,
      )}
    >
      <BaseCheckbox.Root
        className={cn(
          'flex size-5 shrink-0 items-center justify-center rounded-[calc(var(--radius-sm)-2px)]',
          'border-2 border-muted-fg bg-surface-raised',
          'transition-colors duration-(--duration-fast) ease-(--ease-out)',
          'data-checked:border-brand-600 data-checked:bg-brand-600',
          'data-disabled:opacity-45',
        )}
        {...props}
      >
        <BaseCheckbox.Indicator className="text-on-brand">
          <Check aria-hidden strokeWidth={3} className="size-3.5" />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      {label}
    </label>
  );
}
