'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { getMainFocusTarget } from '@/shared/lib/move-focus';

/** Link in the "no doctors" panel. The panel goes away with its links, so focus moves first. */
export function WidenSearchLink(props: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      scroll={false}
      onClick={() => getMainFocusTarget()?.focus({ preventScroll: true })}
    />
  );
}
