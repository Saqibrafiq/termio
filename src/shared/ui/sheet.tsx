'use client';

import { Drawer } from '@base-ui/react/drawer';
import { X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { useMediaQuery } from '@/shared/lib/use-media-query';
import { IconButton } from './icon-button';
import { backdropClasses, overlayTitleClasses } from './overlay-styles';
import { useHasMounted } from './use-lazy-popup';

/** Matches Tailwind's `sm` breakpoint, where the sheet moves from the bottom to the right. */
const SIDE_SHEET_QUERY = '(min-width: 40rem)';

export type SheetProps = Omit<Drawer.Root.Props, 'swipeDirection'>;

/**
 * Holds the open state (`open` / `defaultOpen` / `onOpenChange`). The sheet slides in from the
 * right on larger screens and up from the bottom on phones, where it can be swiped away.
 * Built on Base UI Drawer.
 */
export function Sheet(props: SheetProps) {
  const isSideSheet = useMediaQuery(SIDE_SHEET_QUERY);
  return <Drawer.Root swipeDirection={isSideSheet ? 'right' : 'down'} {...props} />;
}

/**
 * A controlled sheet for code that loads when it is first opened. It mounts closed and opens
 * right after, so the first opening slides in like every other one.
 */
export function LazySheet({ open, ...props }: SheetProps) {
  const hasMounted = useHasMounted();
  return <Sheet open={open && hasMounted} {...props} />;
}

export const SheetTrigger = Drawer.Trigger;
export const SheetClose = Drawer.Close;

export type SheetContentProps = {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Actions pinned to the bottom, below a divider. */
  footer?: ReactNode;
  /** Where focus goes on closing, when the control that opened the sheet may be gone. */
  finalFocus?: Drawer.Popup.Props['finalFocus'];
  className?: string;
};

export function SheetContent({
  title,
  description,
  children,
  footer,
  finalFocus,
  className,
}: SheetContentProps) {
  return (
    <Drawer.Portal>
      <Drawer.Backdrop className={backdropClasses} />
      {/* The viewport enables swipe-to-dismiss and touch scroll locking. */}
      <Drawer.Viewport className="fixed inset-0 z-50">
        <Drawer.Popup
          finalFocus={finalFocus}
          className={cn(
            'fixed z-50 flex flex-col bg-surface-raised text-fg shadow-raised outline-none',
            'inset-x-0 bottom-0 max-h-[calc(100dvh-2rem)] rounded-t-lg',
            'sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-full sm:max-w-120 sm:rounded-l-lg sm:rounded-tr-none',
            'translate-x-[var(--drawer-swipe-movement-x,0px)] translate-y-[var(--drawer-swipe-movement-y,0px)]',
            'transition-[translate] duration-(--duration-slow) ease-(--ease-out) data-swiping:duration-0',
            'data-ending-style:duration-(--duration-base)',
            'data-ending-style:translate-y-full data-starting-style:translate-y-full',
            'sm:data-starting-style:translate-x-full sm:data-starting-style:translate-y-0',
            'sm:data-ending-style:translate-x-full sm:data-ending-style:translate-y-0',
            className,
          )}
        >
          <div
            aria-hidden
            className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-border sm:hidden"
          />
          <header className="flex items-start gap-4 px-5 pt-5 sm:px-7 sm:pt-7">
            <div className="grid flex-1 gap-2">
              <Drawer.Title className={overlayTitleClasses}>{title}</Drawer.Title>
              {description && (
                <Drawer.Description className="text-muted-fg">{description}</Drawer.Description>
              )}
            </div>
            <Drawer.Close
              render={<IconButton variant="ghost" label="Close" icon={<X strokeWidth={1.75} />} />}
            />
          </header>
          <Drawer.Content className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
            {children}
          </Drawer.Content>
          {footer && (
            <div className="flex gap-3 border-t border-border px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-7 sm:py-6">
              {footer}
            </div>
          )}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  );
}

/** Footer layout from the Side sheet design: secondary action, then the main action filling the row. */
export function SheetFooterActions({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex w-full gap-3 *:last:flex-1', className)} {...props} />;
}
