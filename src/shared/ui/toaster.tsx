'use client';

import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import { Toaster as SonnerToaster, type ToasterProps as SonnerToasterProps } from 'sonner';

export type ToasterProps = {
  /** Distance from the screen edges on phones, for example to clear a fixed tab bar. */
  mobileOffset?: SonnerToasterProps['mobileOffset'];
};

const iconClasses = 'size-5';

/**
 * Renders toasts (Sonner) in the style of the Toast design. Mount once in a layout and
 * call `toast.success(…)` / `toast.info(…)` / `toast.error(…)` from anywhere. Toasts are
 * announced politely to screen readers; actions such as Undo go in `action`.
 */
export function Toaster({ mobileOffset }: ToasterProps) {
  return (
    <SonnerToaster
      position="bottom-center"
      mobileOffset={mobileOffset}
      closeButton
      containerAriaLabel="Notifications"
      icons={{
        success: <CircleCheck aria-hidden strokeWidth={1.75} className={iconClasses} />,
        info: <Info aria-hidden strokeWidth={1.75} className={iconClasses} />,
        warning: <TriangleAlert aria-hidden strokeWidth={1.75} className={iconClasses} />,
        error: <CircleAlert aria-hidden strokeWidth={1.75} className={iconClasses} />,
        loading: (
          <LoaderCircle aria-hidden strokeWidth={1.75} className={`${iconClasses} animate-spin`} />
        ),
        close: <X aria-hidden strokeWidth={2} className="size-4" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-3 rounded-lg bg-fg py-3 pr-3 pl-4 font-sans text-sm text-surface shadow-raised sm:w-max sm:max-w-[min(36rem,calc(100vw-2rem))] dark:border dark:border-border dark:bg-surface-2 dark:text-fg',
          icon: 'flex shrink-0 text-accent-400',
          content: 'grid flex-1 gap-0.5',
          title: 'font-medium',
          description: 'text-surface/80 dark:text-muted-fg',
          actionButton:
            'shrink-0 cursor-pointer rounded-sm px-2 py-1 font-semibold text-accent-400 hover:bg-surface/10 dark:hover:bg-fg/10',
          cancelButton: 'shrink-0 cursor-pointer rounded-sm px-2 py-1 font-semibold',
          closeButton:
            'order-last grid size-8 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-surface/10 dark:hover:bg-fg/10',
          error: '[&_[data-icon]]:text-danger',
        },
      }}
    />
  );
}

export { toast } from 'sonner';
