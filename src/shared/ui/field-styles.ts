/**
 * Shared look of text inputs, selects and textareas: border, hover, invalid and disabled
 * states. Focus uses the global focus-visible outline; the border turns brand at the same time.
 */
export const fieldControlClasses = [
  'w-full rounded-md border border-border bg-surface-raised text-base text-fg',
  'placeholder:text-muted-fg',
  'transition-colors duration-(--duration-fast) ease-(--ease-out)',
  'hover:border-muted-fg focus-visible:border-brand-600',
  'aria-invalid:border-danger aria-invalid:hover:border-danger',
  'disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-2 disabled:text-muted-fg/70',
  'disabled:placeholder:text-muted-fg/60',
].join(' ');
