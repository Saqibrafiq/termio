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

/** Account pill on the green hero (desktop): who is signed in, and sign out. */
export function UserMenu({ user, className }: { user: SessionUser; className?: string }) {
  const [isSigningOut, startSignOut] = useTransition();

  return (
    <Menu>
      <MenuTrigger
        aria-label={`Account: ${user.name}`}
        className={cn(
          'flex h-11 cursor-pointer items-center gap-2 rounded-full bg-on-hero/10 py-1.5 pr-3 pl-1.5 text-sm font-medium text-on-hero',
          'transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-on-hero/20',
          'focus-visible:outline-on-hero data-popup-open:bg-on-hero/20',
          className,
        )}
      >
        <Avatar name={user.name} size="sm" />
        <span aria-hidden>{user.name}</span>
        <ChevronDown aria-hidden className="size-4" />
      </MenuTrigger>
      <MenuContent>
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
