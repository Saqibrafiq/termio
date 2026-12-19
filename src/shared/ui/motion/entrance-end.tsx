'use client';

import { useEffect } from 'react';

/** Longest entrance: 8 staggered items (40 ms apart) plus one 200 ms fade. */
const ENTRANCE_MS = 8 * 40 + 200;

/**
 * Marks the page as entered once the first entrance has played, so `animate-enter` items
 * that mount later (new results after a filter change) appear at once instead of replaying it.
 */
export function EntranceEnd() {
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      document.documentElement.dataset.entered = '';
    }, ENTRANCE_MS);
    return () => window.clearTimeout(timeout);
  }, []);
  return null;
}
