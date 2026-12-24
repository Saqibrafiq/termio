'use client';

import { ChevronDown, LogOut, Mail } from 'lucide-react';
import Link from 'next/link';
import { useTransition } from 'react';
import { DEMO_OUTBOX_PATH } from '@/shared/lib/app-paths';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import {
  Menu,
  MenuContent,
  MenuHeader,
  MenuItem,
  MenuLinkItem,
  MenuSeparator,
  MenuTrigger,
} from '@/shared/ui/menu';
import { signOutAction } from '../api/actions';
import type { SessionUser } from '@/shared/auth/session-user';

export const ROLE_LABELS = { patient: 'Patient', doctor: 'Doctor' } as const;

/**
 * Account control (desktop): who is signed in, the demo outbox and sign out. `pill` sits on
 * the green hero; `sidebar` fills the foot of the doctor portal's sidebar.
 */
export function UserMenu({
  user,
  appearance = 'pill',
  className,
}: {
  user: SessionUser;
  appearance?: 'pill' | 'sidebar';
  className?: string;
}) {
  const [isSigningOut, startSignOut] = useTransition();

  return (
    <Menu>
      <MenuTrigger
        // The pill shows only the name, so it is named in full; the sidebar's text is the name.
        aria-label={appearance === 'pill' ? `Account: ${user.name}` : undefined}
        className={cn(
          'flex cursor-pointer items-center gap-2 text-sm font-medium text-on-hero',
          'transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-on-hero/20',
          'focus-visible:outline-on-hero data-popup-open:bg-on-hero/20',
          appearance === 'pill'
            ? 'h-11 rounded-full bg-on-hero/10 py-1.5 pr-3 pl-1.5'
            : 'w-full gap-3 rounded-md p-2 text-left',
          className,
        )}
      >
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
      </MenuTrigger>
      <MenuContent align={appearance === 'pill' ? 'end' : 'start'}>
        <MenuHeader>
          <span className="font-medium">{user.name}</span>
          <Badge tone="brand" className="justify-self-start">
            {ROLE_LABELS[user.role]}
          </Badge>
        </MenuHeader>
        <MenuSeparator />
        <MenuLinkItem render={<Link href={DEMO_OUTBOX_PATH} />}>
          <Mail aria-hidden />
          Demo outbox
        </MenuLinkItem>
        <MenuItem disabled={isSigningOut} onClick={() => startSignOut(() => signOutAction())}>
          <LogOut aria-hidden />
          {isSigningOut ? 'Signing out…' : 'Sign out'}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
