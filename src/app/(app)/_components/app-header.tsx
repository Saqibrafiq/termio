import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { AccountSheet, UserMenu } from '@/features/auth';
import { getSessionUser } from '@/features/auth/server';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Logo } from '@/shared/ui/logo';
import { ThemeToggle } from '@/shared/ui/theme-toggle';
import { MainNavigation, MainNavigationLinks } from './main-navigation';
import { getNavigationItems } from './navigation';

async function SessionNavigation() {
  const user = await getSessionUser();
  return <MainNavigation items={getNavigationItems(user?.role ?? null)} />;
}

async function AccountControls() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Link
        href="/login"
        className={cn(
          'flex h-11 items-center rounded-full bg-surface-raised px-5 text-sm font-medium text-fg',
          'transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-surface-2 focus-visible:outline-on-hero',
        )}
      >
        Try the demo
      </Link>
    );
  }
  return (
    <>
      <UserMenu user={user} className="max-md:hidden" />
      <AccountSheet
        user={user}
        trigger={
          <button
            type="button"
            aria-label={`Account: ${user.name}`}
            className="cursor-pointer rounded-full focus-visible:outline-on-hero md:hidden"
          >
            <Avatar name={user.name} className="size-11 text-base" />
          </button>
        }
      />
    </>
  );
}

export type AppHeaderProps = {
  /** On phones, a page title in place of the logo (for example "Doctor profile"). */
  mobileTitle?: string;
  /** On phones, a back button shown before the title. */
  mobileBack?: ReactNode;
};

/**
 * Logo, main navigation and account controls, on the green hero. Pages deeper in a flow can
 * swap the logo for a back button and a title on phones; the tab bar still offers the account.
 */
export function AppHeader({ mobileTitle, mobileBack }: AppHeaderProps) {
  const hasMobileTitle = mobileTitle !== undefined;
  return (
    <header className="flex items-center justify-between gap-4 py-4 sm:py-5">
      {hasMobileTitle && <div className="size-11 md:hidden">{mobileBack}</div>}
      <Link
        href="/"
        className={cn(
          'rounded-sm focus-visible:outline-on-hero',
          hasMobileTitle && 'max-md:hidden',
        )}
      >
        <Logo variant="on-hero" />
      </Link>
      {hasMobileTitle && <p className="font-medium text-on-hero md:hidden">{mobileTitle}</p>}
      <Suspense fallback={<MainNavigationLinks items={getNavigationItems(null)} pathname={null} />}>
        <SessionNavigation />
      </Suspense>
      <div className="flex items-center gap-3">
        <ThemeToggle variant="on-hero" />
        <div className={cn('contents', hasMobileTitle && 'max-md:hidden')}>
          <Suspense
            fallback={<div aria-hidden className="size-11 rounded-full bg-on-hero/10 md:w-48" />}
          >
            <AccountControls />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
