'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/** Holds the open state. Keyboard support (arrows, Home/End, typeahead, Escape) comes from Base UI. */
export const Menu = BaseMenu.Root;
export const MenuTrigger = BaseMenu.Trigger;

export type MenuContentProps = ComponentProps<typeof BaseMenu.Popup> & {
  align?: 'start' | 'center' | 'end';
};

export function MenuContent({ className, align = 'end', ...props }: MenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner sideOffset={8} align={align} className="z-50 outline-none">
        <BaseMenu.Popup
          className={cn(
            'min-w-56 origin-(--transform-origin) rounded-md border border-border bg-surface-raised p-1.5 text-fg shadow-raised outline-none',
            'transition-[opacity,scale] duration-(--duration-base) ease-(--ease-out)',
            'data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-(--duration-fast)',
            'data-starting-style:scale-98 data-starting-style:opacity-0',
            className,
          )}
          {...props}
        />
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

const itemClasses = [
  'flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-sm outline-none select-none',
  'data-highlighted:bg-surface-2 data-disabled:cursor-not-allowed data-disabled:text-muted-fg/60',
  '[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-fg',
].join(' ');

export function MenuItem({ className, ...props }: ComponentProps<typeof BaseMenu.Item>) {
  return <BaseMenu.Item className={cn(itemClasses, className)} {...props} />;
}

export function MenuSeparator({ className, ...props }: ComponentProps<typeof BaseMenu.Separator>) {
  return <BaseMenu.Separator className={cn('my-1.5 h-px bg-border', className)} {...props} />;
}

/** Non-interactive heading at the top of a menu, e.g. who is signed in. */
export function MenuHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('grid gap-1 px-3 pt-2 pb-1.5', className)} {...props} />;
}
