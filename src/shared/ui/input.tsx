import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { fieldControlClasses } from './field-styles';

export type InputProps = ComponentProps<'input'> & {
  /** Decorative icon at the start, for example `Search`. */
  icon?: LucideIcon;
  /** Marks the field invalid (red border, `aria-invalid`). Pair it with an error message. */
  isInvalid?: boolean;
};

/** Single-line text field, 44px tall. Give it a visible `<label>` or an `aria-label`. */
export function Input({ icon: Icon, isInvalid = false, className, ...props }: InputProps) {
  const input = (
    <input
      aria-invalid={isInvalid || undefined}
      className={cn(fieldControlClasses, 'h-11 px-4', Icon && 'pl-11', !Icon && className)}
      {...props}
    />
  );
  if (!Icon) return input;
  return (
    <div className={cn('relative', className)}>
      <Icon
        aria-hidden
        strokeWidth={1.75}
        className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-fg"
      />
      {input}
    </div>
  );
}
