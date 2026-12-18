import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const mergeClasses = extendTailwindMerge({
  extend: {
    theme: {
      color: [
        'surface',
        'surface-raised',
        'surface-2',
        'border',
        'fg',
        'muted-fg',
        'brand-50',
        'brand-100',
        'brand-500',
        'brand-600',
        'brand-700',
        'brand-800',
        'on-brand',
        'accent-50',
        'accent-400',
        'accent-600',
        'accent-700',
        'on-accent',
        'danger-50',
        'danger',
        'danger-600',
        'danger-700',
        'on-danger',
        'success',
        'warning',
      ],
      shadow: ['soft', 'raised'],
    },
  },
});

/** Join class names and let later Tailwind classes override earlier ones. */
export function cn(...inputs: ClassValue[]): string {
  return mergeClasses(clsx(inputs));
}
