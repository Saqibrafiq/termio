'use client';

import { ChevronDown } from 'lucide-react';
import { lazy, Suspense, useState, type ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { DESKTOP_QUERY, useMediaQuery } from '@/shared/lib/use-media-query';
import { Avatar } from '@/shared/ui/avatar';
import type { SessionUser } from '@/shared/auth/session-user';
import { ROLE_LABELS } from '../lib/role-labels';

const UserMenuPopup = lazy(() => import('./user-menu-popup'));

type UserMenuProps = {
  user: SessionUser;
  appearance?: 'pill' | 'sidebar';
  className?: string;
};

/** What the menu's button looks like, shared by the button before and after the menu loads. */
export function getUserButtonProps({ user, appearance = 'pill', className }: UserMenuProps) {
  return {
    // The pill shows only the name, so it is named in full; the sidebar's text is the name.
    'aria-label': appearance === 'pill' ? `Account: ${user.name}` : undefined,
    className: cn(
      'flex cursor-pointer items-center gap-2 text-sm font-medium text-on-hero',
      'transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-on-hero/20',
      'focus-visible:outline-on-hero data-popup-open:bg-on-hero/20',
      appearance === 'pill'
        ? 'h-11 rounded-full bg-on-hero/10 py-1.5 pr-3 pl-1.5'
        : 'w-full gap-3 rounded-md p-2 text-left',
      className,
    ),
    children: (
      <>
        <Avatar name={user.name} size={appearance === 'pill' ? 'sm' : undefined} />
        {appearance === 'pill' ? (
          <span aria-hidden>{user.name}</span>
        ) : (
          <span className="grid min-w-0 flex-1">
            <span className="truncate">
              <span className="sr-only">Account: </span>
              {user.name}
            </span>
            <span className="text-xs font-normal text-on-hero/75">
              {user.isDemo ? 'Demo account' : ROLE_LABELS[user.role]}
            </span>
          </span>
        )}
        <ChevronDown aria-hidden className="size-4 shrink-0" />
      </>
    ),
  } satisfies ComponentProps<'button'>;
}

/**
 * Account control (desktop): who is signed in, the demo outbox and sign out. `pill` sits on
 * the green hero; `sidebar` fills the foot of the doctor portal's sidebar. Phones use
 * AccountSheet and never load the menu.
 */
export function UserMenu(props: UserMenuProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const [isOpenRequested, setIsOpenRequested] = useState(false);
  const buttonProps = getUserButtonProps(props);
  const placeholder = (
    <button
      type="button"
      aria-haspopup="menu"
      onClick={() => setIsOpenRequested(true)}
      {...buttonProps}
    />
  );

  if (!isDesktop) return placeholder;
  return (
    <Suspense fallback={placeholder}>
      <UserMenuPopup {...props} defaultOpen={isOpenRequested} />
    </Suspense>
  );
}
