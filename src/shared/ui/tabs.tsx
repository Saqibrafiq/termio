'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { cn } from '@/shared/lib/cn';

/** Tabs root: holds the selected value (`value` / `defaultValue` / `onValueChange`). Built on Base UI. */
export function Tabs({ className, ...props }: BaseTabs.Root.Props & { className?: string }) {
  return <BaseTabs.Root className={cn('grid gap-6', className)} {...props} />;
}

export function TabsList({ className, ...props }: BaseTabs.List.Props & { className?: string }) {
  return <BaseTabs.List className={cn('flex flex-wrap gap-2', className)} {...props} />;
}

export type TabProps = BaseTabs.Tab.Props & {
  className?: string;
  /** Number shown in a small circle after the label, for example the number of appointments. */
  count?: number;
};

/** Pill-shaped tab; the selected one is filled. Arrow keys move between tabs. */
export function Tab({ className, count, children, ...props }: TabProps) {
  return (
    <BaseTabs.Tab
      className={cn(
        'group inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap text-muted-fg',
        'transition-colors duration-(--duration-base) ease-(--ease-out)',
        'hover:text-fg data-active:bg-fg data-active:text-surface',
        'data-disabled:cursor-not-allowed data-disabled:opacity-45',
        count !== undefined && 'pr-2',
        className,
      )}
      {...props}
    >
      {children}
      {count !== undefined && (
        <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-xs text-fg tabular-nums transition-colors duration-(--duration-base) group-data-active:bg-surface/15 group-data-active:text-surface">
          {count}
        </span>
      )}
    </BaseTabs.Tab>
  );
}

export function TabsPanel({ className, ...props }: BaseTabs.Panel.Props & { className?: string }) {
  return <BaseTabs.Panel className={cn('rounded-md', className)} {...props} />;
}
