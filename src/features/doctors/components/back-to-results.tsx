'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

const STORAGE_KEY = 'termio:last-doctor-search';
const SEARCH_PATH = '/doctors';

/** Remembers the current search URL for this tab, so a profile can link back to it. */
export function RememberSearch() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  useEffect(() => {
    if (pathname !== SEARCH_PATH) return;
    const query = searchParams.toString();
    sessionStorage.setItem(STORAGE_KEY, query ? `${SEARCH_PATH}?${query}` : SEARCH_PATH);
  }, [pathname, searchParams]);
  return null;
}

function subscribeToNothing() {
  return () => {};
}

/** The stored search, read after hydration (the server has no session storage). */
function useLastSearchHref(): string {
  const stored = useSyncExternalStore(
    subscribeToNothing,
    () => sessionStorage.getItem(STORAGE_KEY),
    () => null,
  );
  return stored?.startsWith(SEARCH_PATH) ? stored : SEARCH_PATH;
}

/** "Back to results": the last search in this tab, with its filters, or the plain search. */
export function BackToResults({
  className,
  children = 'Back to results',
  'aria-label': ariaLabel,
}: {
  className?: string;
  children?: ReactNode;
  'aria-label'?: string;
}) {
  const href = useLastSearchHref();
  return (
    <Link href={href} aria-label={ariaLabel} className={className}>
      <ChevronLeft aria-hidden strokeWidth={2} className="size-4" />
      {children}
    </Link>
  );
}
