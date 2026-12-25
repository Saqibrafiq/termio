'use client';

import { CalendarDays, SlidersHorizontal, Sun, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/shared/lib/cn';
import {
  getNavigationItems,
  isActiveItem,
  type NavigationHref,
} from '../../_components/navigation';
import { SpokenSpace } from '@/shared/ui/spoken-space';

const ICONS: Partial<Record<NavigationHref, LucideIcon>> = {
  '/doctor': Sun,
  '/doctor/week': CalendarDays,
  '/doctor/availability': SlidersHorizontal,
};

/** Today, Week and Availability; Today carries the number of appointments today. */
export function DoctorSidebarNavigation({ todayCount }: { todayCount: number | null }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="grid gap-1">
        {getNavigationItems('doctor').map((item) => {
          const isActive = isActiveItem(pathname, item);
          const Icon = ICONS[item.href] ?? Sun;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex h-12 items-center gap-3 rounded-md px-4 font-medium',
                  'transition-colors duration-(--duration-fast) ease-(--ease-out) focus-visible:outline-on-hero',
                  isActive
                    ? 'bg-surface-raised text-fg shadow-soft'
                    : 'text-on-hero hover:bg-on-hero/10',
                )}
              >
                <Icon
                  aria-hidden
                  strokeWidth={1.75}
                  className={cn('size-5', isActive ? 'text-brand-700' : 'text-on-hero/85')}
                />
                <span className="flex-1">{item.label}</span>
                <SpokenSpace />
                {item.href === '/doctor' && todayCount !== null && todayCount > 0 && (
                  <span
                    className={cn(
                      'grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs',
                      isActive ? 'bg-brand-50 text-brand-700' : 'bg-on-hero/15 text-on-hero',
                    )}
                  >
                    {todayCount}
                    <span className="sr-only"> appointments</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
