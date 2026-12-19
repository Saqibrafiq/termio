import { cva, type VariantProps } from 'class-variance-authority';

/**
 * Pill for one appointment time. Used by links (search cards) and by the slot picker's
 * radios, so it is a class recipe rather than a component. States follow the Time chip
 * design: default, hover, focus, selected (`aria-checked` / `data-selected`), unavailable.
 */
export const timeChipVariants = cva(
  [
    'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent font-medium tabular-nums select-none',
    'bg-brand-50 text-brand-700',
    'transition-[background-color,border-color,color,transform] duration-(--duration-fast) ease-(--ease-out)',
    'hover:border-brand-500 hover:bg-brand-100 active:scale-[0.97]',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
    'aria-checked:border-brand-600 aria-checked:bg-brand-600 aria-checked:text-on-brand',
    'data-selected:border-brand-600 data-selected:bg-brand-600 data-selected:text-on-brand',
    'aria-disabled:cursor-not-allowed aria-disabled:border-transparent aria-disabled:bg-surface-2 aria-disabled:text-muted-fg aria-disabled:active:scale-100',
  ],
  {
    variants: {
      size: {
        sm: 'h-8 min-w-14 px-3 text-sm',
        md: 'h-10 min-w-20 px-4 text-base',
      },
    },
    defaultVariants: { size: 'md' },
  },
);

export type TimeChipVariants = VariantProps<typeof timeChipVariants>;
