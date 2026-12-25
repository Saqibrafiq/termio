'use client';

import { Info, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { getMainFocusTarget } from '@/shared/lib/move-focus';
import { IconButton } from '@/shared/ui/icon-button';

const STORAGE_KEY = 'termio-demo-banner-dismissed';
const listeners = new Set<() => void>();
let hiddenWithoutStorage = false;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function isDismissed(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function dismiss() {
  try {
    sessionStorage.setItem(STORAGE_KEY, 'true');
  } catch {
    // Storage can be blocked; the banner then hides until the next page load.
  }
  hiddenWithoutStorage = true;
  getMainFocusTarget()?.focus({ preventScroll: true });
  for (const listener of listeners) listener();
}

/** Slim notice on every app page. Dismissing hides it for the rest of the browser session. */
export function DemoBanner() {
  const isHidden = useSyncExternalStore(
    subscribe,
    () => hiddenWithoutStorage || isDismissed(),
    () => false,
  );
  if (isHidden) return null;

  return (
    <aside aria-label="Demo notice" className="bg-accent-50 text-sm text-fg">
      <div className="mx-auto flex w-full max-w-300 items-center gap-2 px-5 py-1 sm:px-8">
        <Info aria-hidden className="size-4 shrink-0 text-accent-700" />
        <p className="flex-1 py-1.5">
          Demo with fictional <span className="max-sm:hidden">doctors and </span>data. Resets
          nightly.
        </p>
        <IconButton
          label="Dismiss demo notice"
          variant="ghost"
          icon={<X />}
          onClick={dismiss}
          className="size-8"
        />
      </div>
    </aside>
  );
}
