'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import * as m from 'motion/react-m';
import { createContext, useContext, useId } from 'react';
import { cn } from '@/shared/lib/cn';
import { SPRING_SNAPPY } from './motion/tokens';

/** Shared `layoutId` of the selected pill, so it slides between the tabs of one list. */
const TabsIndicatorContext = createContext<string | null>(null);

/** Tabs root: holds the selected value (`value` / `defaultValue` / `onValueChange`). Built on Base UI. */
export function Tabs({ className, ...props }: BaseTabs.Root.Props & { className?: string }) {
  return <BaseTabs.Root className={cn('grid gap-6', className)} {...props} />;
}

export function TabsList({ className, ...props }: BaseTabs.List.Props & { className?: string }) {
  const indicatorId = useId();
  return (
    <TabsIndicatorContext value={indicatorId}>
      <BaseTabs.List className={cn('flex flex-wrap gap-2', className)} {...props} />
    </TabsIndicatorContext>
  );
}

export type TabProps = Omit<BaseTabs.Tab.Props, 'render'> & {
  className?: string;
  /** Number shown in a small circle after the label, for example the number of appointments. */
  count?: number;
};

/** Pill-shaped tab; the filled pill slides to the selected tab. Arrow keys move between tabs. */
export function Tab({ className, count, children, ...props }: TabProps) {
  const indicatorId = useContext(TabsIndicatorContext);
  return (
    <BaseTabs.Tab
      className={cn(
        'group relative isolate inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap text-muted-fg',
        'transition-colors duration-(--duration-base) ease-(--ease-out)',
        'hover:text-fg data-active:text-surface',
        'data-disabled:cursor-not-allowed data-disabled:opacity-45',
        count !== undefined && 'pr-2',
        className,
      )}
      render={(tabProps, state) => (
        <button {...tabProps}>
          {state.active && (
            <m.span
              aria-hidden
              layoutId={indicatorId ?? undefined}
              transition={SPRING_SNAPPY}
              className="absolute inset-0 -z-10 rounded-full bg-fg"
            />
          )}
          {tabProps.children}
        </button>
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
