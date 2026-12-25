import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Suspense } from 'react';
import { LazyToaster } from '@/shared/ui/lazy-toaster';
import { BottomTabBarView } from './_components/bottom-tab-bar';
import { getNavigationItems } from './_components/navigation';
import { SessionTabBar } from './_components/session-tab-bar';
import { VisitorFooter } from './_components/visitor-footer';

/**
 * Shell for app pages: the page (which starts with its own hero), a footer for visitors who
 * are not signed in, the phone tab bar and toasts, plus the `@modal` slot (booking over the
 * profile). NuqsAdapter lets client filters read and write the URL search params.
 */
export default function AppLayout({ children, modal }: LayoutProps<'/'>) {
  return (
    <NuqsAdapter>
      {/* Room for the fixed tab bar on phones. */}
      <div className="flex flex-1 flex-col max-md:pb-20">
        {children}
        <Suspense fallback={null}>
          <VisitorFooter />
        </Suspense>
      </div>
      {/* Its own boundary, so a slot page never blocks instant navigation to the page below. */}
      <Suspense fallback={null}>{modal}</Suspense>
      <Suspense
        fallback={<BottomTabBarView items={getNavigationItems(null)} user={null} pathname={null} />}
      >
        <SessionTabBar />
      </Suspense>
      {/* On phones, toasts sit above the tab bar. */}
      <LazyToaster mobileOffset={{ bottom: 'calc(6rem + env(safe-area-inset-bottom))' }} />
    </NuqsAdapter>
  );
}
