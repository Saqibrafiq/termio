import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Suspense } from 'react';
import { AppFooter } from './_components/app-footer';
import { BottomTabBarView } from './_components/bottom-tab-bar';
import { DemoBanner } from './_components/demo-banner';
import { getNavigationItems } from './_components/navigation';
import { SessionTabBar } from './_components/session-tab-bar';

/**
 * Shell for app pages: demo notice, the page (which starts with its own hero), and the phone
 * tab bar. NuqsAdapter lets client filters read and write the URL search params.
 */
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <NuqsAdapter>
      <DemoBanner />
      {/* Room for the fixed tab bar on phones. */}
      <div className="flex flex-1 flex-col max-md:pb-20">
        {children}
        <AppFooter />
      </div>
      <Suspense
        fallback={<BottomTabBarView items={getNavigationItems(null)} user={null} pathname={null} />}
      >
        <SessionTabBar />
      </Suspense>
    </NuqsAdapter>
  );
}
