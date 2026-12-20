'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/shared/lib/cn';
import { isActivePath, type NavigationItem } from './navigation';

/** Pill navigation on the hero (tablet and up). */
export function MainNavigation({ items }: { items: NavigationItem[] }) {
  return <MainNavigationLinks items={items} pathname={usePathname()} />;
}

/**
 * The links with a given active path. Loading fallbacks pass null: on dynamic routes the
 * pathname is request data and can't be read outside Suspense.
 */
export function MainNavigationLinks({
  items,
  pathname,
}: {
  items: NavigationItem[];
  pathname: string | null;
}) {
  return (
    <nav aria-label="Main" className="max-md:hidden">
      <ul className="flex items-center gap-1 rounded-full bg-on-hero/10 p-1">
        {items.map((item) => {
          const isActive = pathname !== null && isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex h-10 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap',
                  'transition-colors duration-(--duration-fast) ease-(--ease-out) focus-visible:outline-on-hero',
                  isActive
                    ? 'bg-surface-raised text-fg shadow-soft'
                    : 'text-on-hero/85 hover:bg-on-hero/10 hover:text-on-hero',
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
