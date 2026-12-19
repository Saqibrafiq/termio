import Link from 'next/link';
import { Suspense } from 'react';
import { Logo } from '@/shared/ui/logo';
import { ThemeToggle } from '@/shared/ui/theme-toggle';
import { AccountArea, AccountAreaSkeleton } from './_components/account-area';
import { DemoBanner } from './_components/demo-banner';

/** Shell for the signed-in app. The full header from the design arrives with the search page. */
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <DemoBanner />
      <header className="mx-auto flex w-full max-w-316 items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-6">
        <Link href="/" className="rounded-sm">
          <Logo />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Suspense fallback={<AccountAreaSkeleton />}>
            <AccountArea />
          </Suspense>
        </div>
      </header>
      {children}
    </>
  );
}
