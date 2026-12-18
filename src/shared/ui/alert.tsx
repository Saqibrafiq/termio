import { cva, type VariantProps } from 'class-variance-authority';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

const alertVariants = cva('flex gap-3 rounded-md border px-4 py-3.5 text-fg', {
  variants: {
    tone: {
      danger: 'border-danger bg-danger-50 [&_[data-slot=icon]]:text-danger',
      warning: 'border-accent-400 bg-accent-50 [&_[data-slot=icon]]:text-accent-700',
      success: 'border-brand-500 bg-brand-50 [&_[data-slot=icon]]:text-brand-700',
      info: 'border-border bg-surface-2 [&_[data-slot=icon]]:text-muted-fg',
    },
  },
  defaultVariants: { tone: 'info' },
});

const ICONS = {
  danger: CircleAlert,
  warning: TriangleAlert,
  success: CircleCheck,
  info: Info,
} as const;

export type AlertProps = Omit<ComponentProps<'div'>, 'title'> &
  VariantProps<typeof alertVariants> & {
    title: ReactNode;
    /**
     * `assertive` for messages that need attention now (form error summary, slot taken),
     * `polite` for status updates. Omit for static content.
     */
    announce?: 'assertive' | 'polite';
  };

export function Alert({
  className,
  tone = 'info',
  title,
  announce,
  children,
  ...props
}: AlertProps) {
  const Icon = ICONS[tone ?? 'info'];
  return (
    <div
      role={announce === 'assertive' ? 'alert' : announce === 'polite' ? 'status' : undefined}
      className={cn(alertVariants({ tone }), className)}
      {...props}
    >
      <Icon data-slot="icon" aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="grid gap-0.5">
        <p className="font-semibold">{title}</p>
        {children && <div className="text-sm text-fg/90">{children}</div>}
      </div>
    </div>
  );
}
