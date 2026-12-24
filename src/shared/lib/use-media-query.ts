'use client';

import { useSyncExternalStore } from 'react';

/** Tailwind's `md` breakpoint, where the phone layout ends. */
export const DESKTOP_QUERY = '(min-width: 48rem)';

/**
 * Whether a media query matches, kept in sync as the viewport changes.
 * Returns `serverValue` during server rendering and hydration.
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener('change', onChange);
      return () => mediaQueryList.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
