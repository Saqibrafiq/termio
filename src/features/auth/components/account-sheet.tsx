'use client';

import { lazy, Suspense, type ReactNode } from 'react';
import type { SessionUser } from '@/shared/auth/session-user';
import { useLazyPopup } from '@/shared/ui/use-lazy-popup';

const loadPanel = () => import('./account-sheet-panel');
const AccountSheetPanel = lazy(loadPanel);

/** Account details on phones: a button (the header avatar or the Account tab) opens a sheet. */
export function AccountSheet({
  user,
  ...buttonAttributes
}: {
  user: SessionUser;
  className?: string;
  'aria-label'?: string;
  children: ReactNode;
}) {
  const { buttonProps, hasOpened, popup } = useLazyPopup('dialog', loadPanel);

  return (
    <>
      <button {...buttonProps} {...buttonAttributes} />
      {hasOpened && (
        <Suspense>
          <AccountSheetPanel user={user} popup={popup} />
        </Suspense>
      )}
    </>
  );
}
