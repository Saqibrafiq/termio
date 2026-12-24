'use client';

import { lazy, Suspense, useState, type ComponentProps } from 'react';
import type { SessionUser } from '@/shared/auth/session-user';

const loadPanel = () => import('./account-sheet-panel');
const AccountSheetPanel = lazy(loadPanel);

type AccountSheetProps = Omit<ComponentProps<'button'>, 'type' | 'onClick'> & {
  user: SessionUser;
};

/**
 * Account details on phones: a button (the header avatar or the Account tab) that opens a
 * sheet. The sheet's code loads on the first press, so it costs desktop visitors nothing.
 */
export function AccountSheet({ user, ...buttonProps }: AccountSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onPointerDown={() => void loadPanel()}
        onClick={() => {
          setHasOpened(true);
          setIsOpen(true);
        }}
        {...buttonProps}
      />
      {hasOpened && (
        <Suspense>
          <AccountSheetPanel user={user} isOpen={isOpen} onOpenChange={setIsOpen} />
        </Suspense>
      )}
    </>
  );
}
