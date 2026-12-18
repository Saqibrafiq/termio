/** Dimmed, blurred page behind dialogs and sheets. Fades with the overlay. */
export const backdropClasses = [
  'fixed inset-0 z-40 bg-fg/40 backdrop-blur-sm dark:bg-surface/70',
  'transition-opacity duration-(--duration-slow) ease-(--ease-out)',
  'data-ending-style:opacity-0 data-ending-style:duration-(--duration-base) data-starting-style:opacity-0',
].join(' ');

/** Serif overlay title, as in the Dialog and Side sheet designs. */
export const overlayTitleClasses = 'font-display text-2xl leading-tight text-fg';
