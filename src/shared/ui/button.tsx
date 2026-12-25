import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/** Shared with links styled as buttons: `<Link className={buttonVariants({ variant: 'secondary' })}>`. */
export const buttonVariants = cva(
  [
    'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 font-medium whitespace-nowrap select-none',
    'transition-[background-color,border-color,color,transform] duration-(--duration-fast) ease-(--ease-out)',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
    'active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 aria-busy:cursor-progress',
    '[&_svg]:size-4 [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-brand-600 text-on-brand hover:bg-brand-700 active:bg-brand-800 disabled:bg-brand-600/45',
        secondary:
          'border border-border bg-surface-raised text-fg hover:bg-surface-2 active:border-brand-500 active:bg-brand-50 disabled:bg-surface-raised disabled:text-muted-fg/70',
        ghost:
          'text-brand-700 hover:bg-brand-50 active:bg-brand-100 disabled:bg-transparent disabled:text-brand-700/60',
        danger:
          'bg-danger text-on-danger hover:bg-danger-600 active:bg-danger-700 disabled:bg-danger/45',
        /** The two actions on the green hero, with a light focus ring. */
        accent:
          'bg-accent-400 text-on-accent hover:bg-accent-400/90 focus-visible:outline-on-hero disabled:bg-accent-400/60',
        'on-hero':
          'border-2 border-on-hero/40 text-on-hero hover:bg-on-hero/10 focus-visible:outline-on-hero disabled:text-on-hero/60',
      },
      size: {
        sm: 'h-8 rounded-sm px-3 text-sm',
        md: 'h-10 rounded-md px-4 text-sm',
        lg: 'h-12 rounded-md px-5 text-base',
        xl: 'h-14 rounded-md px-8 text-base [&_svg]:size-5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner, keeps the label, and blocks clicks while an action runs. */
    isLoading?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  isLoading = false,
  disabled,
  type = 'button',
  children,
  onClick,
  ...props
}: ButtonProps) {
  // While loading the button keeps its colour (the Button design) and stays focusable,
  // but is announced as disabled and ignores clicks.
  return (
    <button
      type={isLoading ? 'button' : type}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled}
      aria-disabled={isLoading || undefined}
      aria-busy={isLoading || undefined}
      onClick={isLoading ? (event) => event.preventDefault() : onClick}
      {...props}
    >
      {isLoading && <LoaderCircle aria-hidden className="animate-spin" />}
      {children}
    </button>
  );
}
