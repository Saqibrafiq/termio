import type { Metadata } from 'next';
import { AppHero } from '../_components/app-hero';

export const metadata: Metadata = { title: 'Find a doctor' };

/** Search filters and results arrive in the next pull request. */
export default function DoctorSearchPage() {
  return (
    <>
      <AppHero>
        <div className="grid max-w-160 gap-5 pt-10 sm:pt-16">
          <h1 className="text-3xl leading-tight text-on-hero sm:text-4xl">
            Book a doctor who has time for you <em className="text-accent-400">this week.</em>
          </h1>
          <p className="text-lg text-on-hero/85">
            Real, bookable availability from 36 practices in Erlangen, Nuremberg and Munich.
          </p>
        </div>
      </AppHero>
      <main id="main" className="mx-auto w-full max-w-300 px-5 py-12 sm:px-8">
        <p className="max-w-prose text-muted-fg">
          Search by specialty, language and date arrives in the next update of this demo.
        </p>
      </main>
    </>
  );
}
