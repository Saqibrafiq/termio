'use client';

import { Mail } from 'lucide-react';
import Link from 'next/link';
import { DEMO_OUTBOX_PATH } from '@/shared/lib/app-paths';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { buttonVariants } from '@/shared/ui/button';
import { LazySheet, SheetClose, SheetContent } from '@/shared/ui/sheet';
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
            {/* Closes the sheet as it navigates. */}
            <SheetClose
              nativeButton={false}
              render={<Link href={DEMO_OUTBOX_PATH} />}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <Mail aria-hidden />
              Demo outbox
            </SheetClose>
            <SignOutButton />
          </div>
        </div>
      </SheetContent>
    </LazySheet>
  );
}
