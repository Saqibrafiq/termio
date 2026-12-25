'use client';

import { LogOut, Mail, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useTransition } from 'react';
import { DEMO_OUTBOX_PATH, PRIVACY_PATH } from '@/shared/lib/app-paths';
import { Badge } from '@/shared/ui/badge';
import { LazyMenu, MenuHeader, MenuItem, MenuLinkItem, MenuSeparator } from '@/shared/ui/menu';
import type { SessionUser } from '@/shared/auth/session-user';
import type { LazyPopupState } from '@/shared/ui/use-lazy-popup';
import { signOutAction } from '../api/actions';
import { ROLE_LABELS } from '../lib/role-labels';

/** The menu UserMenu opens; loaded on first use. */
export default function UserMenuPopup({
  user,
  popup,
  align,
}: {
  user: SessionUser;
  popup: LazyPopupState;
  align: 'start' | 'end';
}) {
  const [isSigningOut, startSignOut] = useTransition();

  return (
    <LazyMenu popup={popup} align={align}>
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
      <MenuLinkItem render={<Link href={PRIVACY_PATH} />}>
        <ShieldCheck aria-hidden />
        Privacy
      </MenuLinkItem>
      <MenuItem disabled={isSigningOut} onClick={() => startSignOut(() => signOutAction())}>
        <LogOut aria-hidden />
        {isSigningOut ? 'Signing out…' : 'Sign out'}
      </MenuItem>
    </LazyMenu>
  );
}
