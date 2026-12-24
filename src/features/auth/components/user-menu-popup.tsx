'use client';

import { LogOut, Mail } from 'lucide-react';
import Link from 'next/link';
import { useTransition, type ComponentProps } from 'react';
import { DEMO_OUTBOX_PATH } from '@/shared/lib/app-paths';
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
import { ROLE_LABELS } from '../lib/role-labels';
import { getUserButtonProps, type UserMenu } from './user-menu';

/** The button and menu UserMenu shows once they have loaded. */
export default function UserMenuPopup({
  defaultOpen,
  ...props
}: ComponentProps<typeof UserMenu> & {
  /** The button was pressed while this was still loading. */
  defaultOpen: boolean;
}) {
  const { user, appearance = 'pill' } = props;
  const [isSigningOut, startSignOut] = useTransition();

  return (
    <Menu defaultOpen={defaultOpen}>
      <MenuTrigger {...getUserButtonProps(props)} />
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
