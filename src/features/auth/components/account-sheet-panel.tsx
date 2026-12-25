'use client';

import { Mail, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { DEMO_OUTBOX_PATH, PRIVACY_PATH } from '@/shared/lib/app-paths';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { buttonVariants } from '@/shared/ui/button';
import { LazySheet, SheetContent } from '@/shared/ui/sheet';
import { ThemeToggle } from '@/shared/ui/theme-toggle';
import type { SessionUser } from '@/shared/auth/session-user';
import type { LazyPopupState } from '@/shared/ui/use-lazy-popup';
import { SignOutButton } from './sign-out-button';
import { ROLE_LABELS } from '../lib/role-labels';

/** The sheet AccountSheet opens; loaded on the first tap. */
export default function AccountSheetPanel({
  user,
  popup,
}: {
  user: SessionUser;
  popup: LazyPopupState;
}) {
  const closeSheet = () => popup.onOpenChange(false);

  return (
    <LazySheet open={popup.open} onOpenChange={popup.onOpenChange}>
      <SheetContent title="Account">
        <div className="grid gap-6">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="grid gap-1">
              <span className="font-medium">{user.name}</span>
              <Badge tone="brand" className="justify-self-start">
                {ROLE_LABELS[user.role]}
              </Badge>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
            <span className="text-sm text-muted-fg">Theme</span>
            <ThemeToggle />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap gap-1">
              <Link
                href={DEMO_OUTBOX_PATH}
                onClick={closeSheet}
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                <Mail aria-hidden />
                Demo outbox
              </Link>
              <Link
                href={PRIVACY_PATH}
                onClick={closeSheet}
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                <ShieldCheck aria-hidden />
                Privacy
              </Link>
            </div>
            <SignOutButton />
          </div>
        </div>
      </SheetContent>
    </LazySheet>
  );
}
