import { ARCHITECTURE_DECISIONS_URL, REPOSITORY_URL } from '@/shared/config/links';

const linkClasses =
  'rounded-sm text-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600';

/** Quiet footer on app pages: what this is (a demo) and where the code lives. */
export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto flex w-full max-w-300 flex-wrap items-center gap-x-6 gap-y-3 px-5 py-6 sm:px-8">
        <span className="font-display text-xl text-brand-700">Termio</span>
        <p className="text-sm text-muted-fg">
          A demo project. All doctors, patients and appointments are fictional.
        </p>
        <nav aria-label="About this project" className="flex gap-5 sm:ml-auto">
          <a href={ARCHITECTURE_DECISIONS_URL} className={linkClasses}>
            How it’s built
          </a>
          <a href={REPOSITORY_URL} className={linkClasses}>
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
