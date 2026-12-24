'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from 'react';

/** What the lazily loaded popup needs from its button. Pass it to LazyMenu, LazyPopover or LazySheet. */
export type LazyPopupState = {
  open: boolean;
  onOpenChange: (open: boolean, details?: { reason: string; event: Event }) => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
  buttonId: string;
  /** Opened with Enter, Space or an arrow key: a menu then starts on its first item. */
  isKeyboardOpen: boolean;
};

/**
 * A button whose menu, popover or sheet loads on first use, so pages don't ship popups most
 * visitors never open. The button itself is always the same element: focus stays on it, and a
 * press while the code is loading opens the popup as soon as it arrives.
 *
 * `load` is the `import()` of the popup; it starts on hover or focus, before the press.
 */
export function useLazyPopup(popupType: 'dialog' | 'menu', load: () => Promise<unknown>) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const buttonId = useId();
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  function openFrom(isKeyboard: boolean) {
    setIsKeyboardOpen(isKeyboard);
    setHasOpened(true);
    setOpen(true);
  }

  function preload() {
    // Offline or blocked: the press tries again.
    load().catch(() => {});
  }

  const popup: LazyPopupState = {
    open,
    onOpenChange(nextOpen, details) {
      // A press on the button counts as "outside" the popup; its click handler closes it.
      const target = details?.reason === 'outside-press' ? details.event.target : null;
      if (target instanceof Node && buttonRef.current?.contains(target)) return;
      setOpen(nextOpen);
    },
    buttonRef,
    buttonId,
    isKeyboardOpen,
  };

  return {
    /** Whether to render the popup: true from the first press on. */
    hasOpened,
    popup,
    buttonProps: {
      ref: buttonRef,
      id: buttonId,
      type: 'button' as const,
      'aria-haspopup': popupType,
      'aria-expanded': open,
      'data-popup-open': open ? '' : undefined,
      onPointerEnter: preload,
      onFocus: preload,
      onClick(event: MouseEvent) {
        // Browsers report no click count for Enter and Space.
        if (open) setOpen(false);
        else openFrom(event.detail === 0);
      },
      onKeyDown(event: KeyboardEvent) {
        if (popupType !== 'menu' || event.key !== 'ArrowDown') return;
        event.preventDefault();
        openFrom(true);
      },
    },
  };
}

/** False until the frame after mounting, so a popup that mounts open still animates in. */
export function useHasMounted(): boolean {
  const [hasMounted, setHasMounted] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setHasMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return hasMounted;
}
