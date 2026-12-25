import { ARCHITECTURE_DECISIONS_URL, REPOSITORY_URL } from '@/shared/config/links';
import { cn } from '@/shared/lib/cn';
import { LegalLinks } from './legal-links';

const linkClasses =
  '-my-1 rounded-sm py-1 text-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600';

interface AppFooterProps {
  /** Lines the footer up with the page above it: the landing page is wider than the app. */
  width?: 'app' | 'landing';
}

/** Quiet footer on every page: what this is (a demo) and where the code lives. */
export function AppFooter({ width = 'app' }: AppFooterProps) {
  return (
    <footer className="mt-auto border-t border-border">
      <div
        className={cn(
          'mx-auto flex w-full flex-wrap items-center gap-x-6 gap-y-3 px-5 py-6 sm:px-8',
          width === 'landing' ? 'max-w-316' : 'max-w-300',
        )}
      >
        <span className="font-display text-xl text-brand-700">Termio</span>
        <p className="text-sm text-muted-fg">
          A demo project. All doctors, patients and appointments are fictional.
        </p>
        <nav aria-label="About this project" className="flex flex-wrap gap-x-5 gap-y-2 sm:ml-auto">
          <a href={ARCHITECTURE_DECISIONS_URL} className={linkClasses}>
            How it’s built
          </a>
          <a href={REPOSITORY_URL} className={linkClasses}>
            GitHub
          </a>
          <LegalLinks className={linkClasses} />
        </nav>
      </div>
    </footer>
  );
}
