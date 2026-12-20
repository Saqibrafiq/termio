'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { IconButton } from './icon-button';
import { backdropClasses, overlayTitleClasses } from './overlay-styles';

/** Holds the open state (`open` / `defaultOpen` / `onOpenChange`). Built on Base UI. */
export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;

export type DialogContentProps = {
  children: ReactNode;
  className?: string;
  /** Shows the × button in the top corner. Confirmation dialogs leave it out. */
  hasCloseButton?: boolean;
  /** Element to focus when the dialog opens; by default the first focusable element. */
  initialFocus?: BaseDialog.Popup.Props['initialFocus'];
  /** Element to focus when the dialog closes; by default the element that opened it. */
  finalFocus?: BaseDialog.Popup.Props['finalFocus'];
};

/**
 * Modal panel: centred on larger screens, docked to the bottom on phones. Focus is trapped
 * inside and returns to the trigger on close; Escape and a click outside close it.
 */
export function DialogContent({
  children,
  className,
  hasCloseButton = false,
  initialFocus,
  finalFocus,
}: DialogContentProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className={backdropClasses} />
      <BaseDialog.Popup
        initialFocus={initialFocus}
        finalFocus={finalFocus}
        className={cn(
          'fixed z-50 grid max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto bg-surface-raised text-fg shadow-raised',
          'inset-x-0 bottom-0 rounded-t-lg px-5 pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]',
          'sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:max-w-140 sm:-translate-1/2 sm:rounded-lg sm:p-8',
          'transition-[opacity,translate,scale] duration-(--duration-slow) ease-(--ease-out)',
          'data-ending-style:duration-(--duration-base)',
          'data-ending-style:translate-y-full data-starting-style:translate-y-full',
          'sm:data-starting-style:-translate-1/2 sm:data-starting-style:scale-98 sm:data-starting-style:opacity-0',
          'sm:data-ending-style:-translate-1/2 sm:data-ending-style:scale-98 sm:data-ending-style:opacity-0',
          className,
        )}
      >
        {hasCloseButton && (
          <BaseDialog.Close
            render={
              <IconButton
                variant="ghost"
                label="Close"
                icon={<X strokeWidth={1.75} />}
                className="absolute top-6 right-6"
              />
            }
          />
        )}
        {children}
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('grid gap-3 pr-10', className)} {...props} />;
}

export function DialogTitle({
  className,
  ...props
}: BaseDialog.Title.Props & { className?: string }) {
  return <BaseDialog.Title className={cn(overlayTitleClasses, className)} {...props} />;
}

export function DialogDescription({
  className,
  ...props
}: BaseDialog.Description.Props & { className?: string }) {
  return <BaseDialog.Description className={cn('text-muted-fg', className)} {...props} />;
}

/** Actions: side by side on the right; stacked full width on phones with the main action on top. */
export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex flex-col-reverse gap-3 *:w-full sm:flex-row sm:justify-end sm:*:w-auto',
        className,
      )}
      {...props}
    />
  );
}

const ICON_TONES = {
  danger: 'bg-danger-50 text-danger',
  brand: 'bg-brand-50 text-brand-700',
  warning: 'bg-accent-50 text-accent-700',
} as const;

/** Tinted tile with an icon above the title, as in the cancel confirmation. */
export function DialogIcon({
  tone = 'brand',
  children,
}: {
  tone?: keyof typeof ICON_TONES;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden
      className={cn('grid size-11 place-items-center rounded-md [&_svg]:size-6', ICON_TONES[tone])}
    >
      {children}
    </div>
  );
}
