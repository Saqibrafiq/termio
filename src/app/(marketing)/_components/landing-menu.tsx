'use client';

import { Menu } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { iconButtonVariants } from '@/shared/ui/icon-button';
import { useLazyPopup } from '@/shared/ui/use-lazy-popup';

const loadPopup = () => import('./landing-menu-popup');
const LandingMenuPopup = lazy(loadPopup);

/** The header links on phones. */
export function LandingMenu() {
  const { buttonProps, hasOpened, popup } = useLazyPopup('menu', loadPopup);
  return (
    <div className="md:hidden">
      <button
        {...buttonProps}
        aria-label="Menu"
        className={iconButtonVariants({ variant: 'on-hero' })}
      >
        <Menu aria-hidden strokeWidth={1.75} />
      </button>
      {hasOpened && (
        <Suspense>
          <LandingMenuPopup popup={popup} />
        </Suspense>
      )}
    </div>
  );
}
