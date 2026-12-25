'use client';

import Link from 'next/link';
import { LazyMenu, MenuLinkItem, MenuSeparator } from '@/shared/ui/menu';
import type { LazyPopupState } from '@/shared/ui/use-lazy-popup';
import { LANDING_LINKS } from './landing-links';

/** The menu LandingMenu opens; loaded on the first tap. */
export default function LandingMenuPopup({ popup }: { popup: LazyPopupState }) {
  return (
    <LazyMenu popup={popup} align="end">
      {LANDING_LINKS.map((link) => (
        <MenuLinkItem key={link.href} href={link.href} closeOnClick>
          {link.label}
        </MenuLinkItem>
      ))}
      <MenuSeparator />
      <MenuLinkItem render={<Link href="/login" />}>Open the demo</MenuLinkItem>
    </LazyMenu>
  );
}
