'use client';

import { CircleAlert, Info } from 'lucide-react';
import { useId, useState, type ChangeEvent, type ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { fieldControlClasses } from './field-styles';

export type TextareaFieldProps = Omit<ComponentProps<'textarea'>, 'maxLength'> & {
  label: string;
  /** Help text under the field, replaced by `error` when there is one. */
  hint?: string;
  /** Error message; marks the field invalid. */
  error?: string;
  /**
   * Shows an "n / max" counter. The field still accepts longer text, so the user can see and
   * fix it; validation reports the error.
   */
  maxLength?: number;
};

/** Multi-line text field with label, hint or error, and an optional character counter. */
export function TextareaField({
  label,
  hint,
  error,
  maxLength,
  id,
  className,
  value,
  defaultValue,
  onChange,
  ...props
}: TextareaFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const messageId = `${fieldId}-message`;
  const counterId = `${fieldId}-counter`;
  const [uncontrolledLength, setUncontrolledLength] = useState(String(defaultValue ?? '').length);
  const length = value === undefined ? uncontrolledLength : String(value).length;
  const isOverLimit = maxLength !== undefined && length > maxLength;
  const message = error ?? hint;

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setUncontrolledLength(event.target.value.length);
    onChange?.(event);
  }

  const describedBy = [message && messageId, maxLength !== undefined && counterId]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn('grid gap-2', className)}>
      <label htmlFor={fieldId} className="text-base font-semibold text-fg">
        {label}
      </label>
      <textarea
        id={fieldId}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(fieldControlClasses, 'min-h-28 resize-none px-4 py-3 leading-normal')}
        {...props}
      />
      {(message || maxLength !== undefined) && (
        <div className="flex items-start gap-4 text-sm leading-5">
          {message && (
            <p
              id={messageId}
              className={cn(
                'flex flex-1 items-start gap-2',
                error ? 'text-danger' : 'text-muted-fg',
              )}
            >
              {error ? (
                <CircleAlert aria-hidden strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
              ) : (
                <Info aria-hidden strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
              )}
              {message}
            </p>
          )}
          {maxLength !== undefined && (
            <p
              id={counterId}
              className={cn(
                'ml-auto shrink-0 text-xs leading-5 font-semibold tabular-nums',
                isOverLimit ? 'text-danger' : 'text-muted-fg',
              )}
            >
              <span aria-hidden>
                {length} / {maxLength}
              </span>
              <span className="sr-only">
                {length} of {maxLength} characters used
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
