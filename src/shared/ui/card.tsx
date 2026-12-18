import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/** Surface for grouped content: radius-lg, 1px border, soft shadow (PLAN.md §7). */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-lg border border-border bg-surface-raised p-6 shadow-soft', className)}
      {...props}
    />
  );
}

export function CardTitle({ className, children, ...props }: ComponentProps<'h2'>) {
  return (
    <h2 className={cn('font-display text-xl text-fg', className)} {...props}>
      {children}
    </h2>
  );
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-sm text-muted-fg', className)} {...props} />;
}
