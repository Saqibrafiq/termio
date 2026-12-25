'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { moveFocusTo } from '@/shared/lib/move-focus';
import { buttonVariants } from '@/shared/ui/button';

/**
 * How much of the list is shown, and the link to the next page (`href` is null on the last one).
 * When the link goes away while in use, focus moves to the text beside it.
 */
export function LoadMore({
  summary,
  progress,
  href,
}: {
  /** "Showing 12 of 36 doctors" */
  summary: string;
  /** 0 to 1 */
  progress: number;
  href: string | null;
}) {
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const wasUsedRef = useRef(false);

  useEffect(() => {
    if (href === null && wasUsedRef.current) moveFocusTo(summaryRef.current);
    wasUsedRef.current = false;
  }, [href]);

  return (
    <div className="grid justify-items-center gap-3 pt-6">
      <p ref={summaryRef} className="text-sm text-muted-fg">
        {summary}
      </p>
      <div aria-hidden className="h-1 w-56 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full origin-left rounded-full bg-brand-600"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
      {href !== null && (
        <Link
          href={href}
          scroll={false}
          onClick={() => {
            wasUsedRef.current = true;
          }}
          className={buttonVariants({ variant: 'secondary', size: 'lg' })}
        >
          Load more doctors
        </Link>
      )}
    </div>
  );
}
