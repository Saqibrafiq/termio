'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Check } from 'lucide-react';
import { useEffect, useRef, type ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { useHasMounted, type LazyPopupState } from './use-lazy-popup';

/** Holds the open state. Keyboard support (arrows, Home/End, typeahead, Escape) comes from Base UI. */
export const Menu = BaseMenu.Root;
export const MenuTrigger = BaseMenu.Trigger;

export type MenuContentProps = ComponentProps<typeof BaseMenu.Popup> & {
  align?: 'start' | 'center' | 'end';
  /** The element to sit next to, when the menu has no MenuTrigger. */
  anchor?: BaseMenu.Positioner.Props['anchor'];
};

export function MenuContent({ className, align = 'end', anchor, ...props }: MenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner
        anchor={anchor}
        sideOffset={8}
        align={align}
        className="z-50 outline-none"
      >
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

/** The menu of a `useLazyPopup('menu', …)` button. */
export function LazyMenu({
  popup: { open, onOpenChange, buttonRef, buttonId, isKeyboardOpen },
  ...props
}: Omit<MenuContentProps, 'anchor'> & { popup: LazyPopupState }) {
  const hasMounted = useHasMounted();
  const isOpen = open && hasMounted;
  const popupRef = useRef<HTMLDivElement>(null);

  // Base UI does this for its own trigger; the pointer leaves the focus on the menu itself.
  useEffect(() => {
    if (!isOpen || !isKeyboardOpen) return;
    const frame = requestAnimationFrame(() => {
      popupRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, isKeyboardOpen]);

  return (
    <Menu open={isOpen} onOpenChange={onOpenChange}>
      <MenuContent
        ref={popupRef}
        aria-labelledby={buttonId}
        anchor={buttonRef}
        finalFocus={buttonRef}
        {...props}
      />
    </Menu>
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

/** A menu entry that navigates; pass the link element with `render`, e.g. a Next `<Link>`. */
export function MenuLinkItem({ className, ...props }: ComponentProps<typeof BaseMenu.LinkItem>) {
  return <BaseMenu.LinkItem className={cn(itemClasses, className)} {...props} />;
}

export function MenuSeparator({ className, ...props }: ComponentProps<typeof BaseMenu.Separator>) {
  return <BaseMenu.Separator className={cn('my-1.5 h-px bg-border', className)} {...props} />;
}

/** Non-interactive heading at the top of a menu, e.g. who is signed in. */
export function MenuHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('grid gap-1 px-3 pt-2 pb-1.5', className)} {...props} />;
}

/** A group of mutually exclusive choices; pair with MenuRadioItem. */
export const MenuRadioGroup = BaseMenu.RadioGroup;

const choiceClasses = cn(itemClasses, 'pr-3 pl-9 relative data-checked:font-medium');

const indicatorClasses = 'absolute left-3 inline-flex [&_svg]:text-brand-700!';

/** One choice of a MenuRadioGroup; shows a check mark when selected and closes the menu. */
export function MenuRadioItem({
  className,
  children,
  closeOnClick = true,
  ...props
}: ComponentProps<typeof BaseMenu.RadioItem>) {
  return (
    <BaseMenu.RadioItem
      className={cn(choiceClasses, className)}
      closeOnClick={closeOnClick}
      {...props}
    >
      <BaseMenu.RadioItemIndicator className={indicatorClasses}>
        <Check aria-hidden strokeWidth={2} />
      </BaseMenu.RadioItemIndicator>
      {children}
    </BaseMenu.RadioItem>
  );
}

/** An on/off choice that keeps the menu open by default, for picking several values. */
export function MenuCheckboxItem({
  className,
  children,
  closeOnClick = false,
  ...props
}: ComponentProps<typeof BaseMenu.CheckboxItem>) {
  return (
    <BaseMenu.CheckboxItem
      className={cn(choiceClasses, className)}
      closeOnClick={closeOnClick}
      {...props}
    >
      <BaseMenu.CheckboxItemIndicator className={indicatorClasses}>
        <Check aria-hidden strokeWidth={2} />
      </BaseMenu.CheckboxItemIndicator>
      {children}
    </BaseMenu.CheckboxItem>
  );
}
