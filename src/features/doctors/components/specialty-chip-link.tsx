'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';

/**
 * Link in the sideways-scrolling specialty row. Browsers leave a half-hidden link where it is
 * when it takes focus, so keyboard focus scrolls it fully into view.
 */
export function SpecialtyChipLink(props: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      scroll={false}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) {
          event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
        }
      }}
    />
  );
}
