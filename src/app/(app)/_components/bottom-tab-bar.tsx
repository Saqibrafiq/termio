'use client';

import {
  CalendarDays,
  Search,
  SlidersHorizontal,
  Sun,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AccountSheet, type SessionUser } from '@/features/auth';
import { cn } from '@/shared/lib/cn';
import { isActiveItem, type NavigationHref, type NavigationItem } from './navigation';

const ICONS: Record<NavigationHref, LucideIcon> = {
  '/doctors': Search,
  '/appointments': CalendarDays,
  '/doctor': Sun,
  '/doctor/week': CalendarDays,
  '/doctor/availability': SlidersHorizontal,
};

const tabClasses =
  'group flex flex-1 cursor-pointer flex-col items-center gap-1 pt-2 pb-1 text-xs font-medium focus-visible:outline-offset-[-2px]';

function TabIcon({ icon: Icon, isActive }: { icon: LucideIcon; isActive: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid h-8 w-14 place-items-center rounded-full transition-colors duration-(--duration-fast) ease-(--ease-out)',
        isActive ? 'bg-brand-50 text-brand-700' : 'text-muted-fg group-hover:text-fg',
      )}
    >
      <Icon className="size-5" strokeWidth={1.75} />
    </span>
  );
}

type BottomTabBarProps = { items: NavigationItem[]; user: SessionUser | null };

/** Fixed tab bar on phones, as in the mobile designs. */
export function BottomTabBar(props: BottomTabBarProps) {
  return <BottomTabBarView {...props} pathname={usePathname()} />;
}

/** The tab bar with a given active path; loading fallbacks pass null (see MainNavigationLinks). */
export function BottomTabBarView({
  items,
  user,
  pathname,
}: BottomTabBarProps & { pathname: string | null }) {
  const isLoginActive = pathname === '/login';

  return (
    <nav
      aria-label="Main"
      // Read by the error reports (shared/monitoring). Left out while the session is loading.
      data-user-role={pathname === null ? undefined : (user?.role ?? 'signed-out')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface-raised pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {items.map((item) => {
          const isActive = pathname !== null && isActiveItem(pathname, item);
          return (
            <li key={item.href} className="flex flex-1">
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(tabClasses, isActive ? 'text-brand-700' : 'text-muted-fg')}
              >
                <TabIcon icon={ICONS[item.href]} isActive={isActive} />
                {item.shortLabel}
              </Link>
            </li>
          );
        })}
        <li className="flex flex-1">
          {user ? (
            <AccountSheet
              user={user}
              trigger={
                <button type="button" className={cn(tabClasses, 'text-muted-fg')}>
                  <TabIcon icon={UserRound} isActive={false} />
                  Account
                </button>
              }
            />
          ) : (
            <Link
              href="/login"
              className={cn(tabClasses, isLoginActive ? 'text-brand-700' : 'text-muted-fg')}
            >
              <TabIcon icon={UserRound} isActive={isLoginActive} />
              Sign in
            </Link>
          )}
        </li>
      </ul>
    </nav>
  );
}
