import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

/** Shared with links styled as icon buttons, such as the week arrows. */
export const iconButtonVariants = cva(
  [
    'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg',
    'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
    'disabled:cursor-not-allowed disabled:text-muted-fg/50',
    '[&_svg]:size-4.5 [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        outline:
          'border border-border bg-surface-raised hover:bg-surface-2 active:bg-brand-50 disabled:bg-surface-raised',
        ghost: 'hover:bg-surface-2 active:bg-brand-50 disabled:bg-transparent',
        /** On the green hero: translucent light fill and a light focus ring. */
        'on-hero':
          'size-11 bg-on-hero/10 text-on-hero hover:bg-on-hero/20 active:bg-on-hero/25 focus-visible:outline-on-hero [&_svg]:size-5',
      },
    },
    defaultVariants: { variant: 'outline' },
  },
);

export type IconButtonProps = Omit<ComponentProps<'button'>, 'children'> &
  VariantProps<typeof iconButtonVariants> & {
    /** Accessible name. Required because the button shows only an icon. */
    label: string;
    icon: ReactNode;
  };

export function IconButton({
  className,
  variant,
  label,
  icon,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(iconButtonVariants({ variant }), className)}
      {...props}
    >
      <span aria-hidden className="contents">
        {icon}
      </span>
    </button>
  );
}
