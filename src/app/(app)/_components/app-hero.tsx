import type { ReactNode } from 'react';
import { AppHeader, type AppHeaderProps } from './app-header';

/**
 * The green hero at the top of app pages: header plus the page's own intro (headline,
 * search, doctor summary). Inset with rounded corners on larger screens, edge to edge on phones.
 */
export function AppHero({ children, ...headerProps }: AppHeaderProps & { children?: ReactNode }) {
  return (
    <div className="bg-hero text-on-hero max-sm:rounded-b-xl sm:mx-4 sm:mt-4 sm:rounded-xl">
      <div className="mx-auto w-full max-w-300 px-5 pb-8 sm:px-8 sm:pb-12">
        <AppHeader {...headerProps} />
        {children}
      </div>
    </div>
  );
}
