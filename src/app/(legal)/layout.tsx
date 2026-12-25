import { AppFooter } from '../_components/app-footer';
import { StatusHeader } from '../_components/status-header';

/** Plain reading layout for the privacy page and the Impressum. */
export default function LegalLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <StatusHeader />
      <main id="main" className="mx-auto w-full max-w-316 flex-1 px-5 pt-6 pb-20 sm:px-8 sm:pt-10">
        <div className="grid max-w-prose gap-10">{children}</div>
      </main>
      <AppFooter width="landing" />
    </>
  );
}
