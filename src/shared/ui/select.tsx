import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { fieldControlClasses } from './field-styles';

export type SelectProps = ComponentProps<'select'> & {
  /** Marks the field invalid (red border, `aria-invalid`). Pair it with an error message. */
  isInvalid?: boolean;
};

/**
 * Native select with the field look. Native on purpose: the platform picker is the most
 * reliable on phones and with screen readers, and it posts with forms without extra code.
 * `className` sizes the wrapper.
 */
export function Select({ isInvalid = false, className, children, ...props }: SelectProps) {
  return (
    <div className={cn('relative', className)}>
      <select
        aria-invalid={isInvalid || undefined}
        className={cn(fieldControlClasses, 'h-11 cursor-pointer appearance-none pr-11 pl-4')}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        strokeWidth={1.75}
        className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-muted-fg"
      />
    </div>
  );
}
