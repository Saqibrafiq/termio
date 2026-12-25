import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/**
 * Placeholder shape for loading states. Shimmers only when the user allows motion.
 * Give it the exact size of the content it stands in for (no layout shift).
 */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn(
        'rounded-sm bg-surface-2',
        'motion-safe:animate-shimmer motion-safe:bg-[linear-gradient(90deg,var(--surface-2)_0%,var(--surface)_50%,var(--surface-2)_100%)] motion-safe:bg-size-[200%_100%]',
        className,
      )}
      {...props}
    />
  );
}
