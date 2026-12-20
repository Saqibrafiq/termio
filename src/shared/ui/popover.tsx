'use client';

import { Popover as BasePopover } from '@base-ui/react/popover';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/** Holds the open state. Focus moves into the popup and back; Escape and outside clicks close it. */
export const Popover = BasePopover.Root;
export const PopoverTrigger = BasePopover.Trigger;
export const PopoverClose = BasePopover.Close;

export type PopoverContentProps = ComponentProps<typeof BasePopover.Popup> & {
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
};

/** The floating panel, styled like menus: raised surface, soft border, quick fade and scale. */
export function PopoverContent({
  className,
  align = 'start',
  sideOffset = 8,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner sideOffset={sideOffset} align={align} className="z-50 outline-none">
        <BasePopover.Popup
          className={cn(
            'origin-(--transform-origin) rounded-lg border border-border bg-surface-raised p-4 text-fg shadow-raised outline-none',
            'transition-[opacity,scale] duration-(--duration-base) ease-(--ease-out)',
            'data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-(--duration-fast)',
            'data-starting-style:scale-98 data-starting-style:opacity-0',
            className,
          )}
          {...props}
        />
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
