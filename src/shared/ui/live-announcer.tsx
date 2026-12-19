'use client';

import { createContext, use, useEffect, useState, type ReactNode } from 'react';

const AnnounceContext = createContext<((message: string) => void) | null>(null);

/**
 * Owns one polite live region that stays mounted while content inside it streams in and is
 * replaced. Screen readers only announce changes to a region that already exists, so a
 * region rendered together with new results would be missed.
 */
export function LiveAnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  return (
    <AnnounceContext value={setMessage}>
      {children}
      <p aria-live="polite" aria-atomic className="sr-only">
        {message}
      </p>
    </AnnounceContext>
  );
}

/** Announces `message` through the nearest LiveAnnouncerProvider whenever it changes. */
export function LiveAnnouncement({ message }: { message: string }) {
  const announce = use(AnnounceContext);
  useEffect(() => {
    announce?.(message);
  }, [announce, message]);
  return null;
}
