'use client';

import { Switch as BaseSwitch } from '@base-ui/react/switch';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export type SwitchProps = Omit<BaseSwitch.Root.Props, 'className' | 'children'> & {
  label: ReactNode;
  className?: string;
};

/** On/off toggle with its label, for settings that apply at once. Built on Base UI. */
export function Switch({ label, className, ...props }: SwitchProps) {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer items-center gap-3 text-sm font-medium text-fg',
        'has-data-disabled:cursor-not-allowed has-data-disabled:text-muted-fg/70',
        className,
      )}
    >
      <BaseSwitch.Root
        className={cn(
          'flex h-6 w-10 shrink-0 items-center rounded-full bg-muted-fg p-0.5',
          'transition-colors duration-(--duration-base) ease-(--ease-out)',
          'data-checked:bg-brand-600 data-disabled:opacity-45',
        )}
        {...props}
      >
        <BaseSwitch.Thumb className="size-5 rounded-full bg-surface-raised shadow-soft transition-transform duration-(--duration-base) ease-(--ease-out) data-checked:translate-x-4" />
      </BaseSwitch.Root>
      {label}
    </label>
  );
}
