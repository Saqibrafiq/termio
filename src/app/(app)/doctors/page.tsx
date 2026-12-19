import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Find a doctor' };

/** Placeholder until the search page (next phase). Public: anyone may browse doctors. */
export default function DoctorSearchPage() {
  return (
    <main id="main" className="mx-auto grid w-full max-w-316 gap-4 px-5 py-16 sm:px-8">
      <h1 className="text-4xl">Find a doctor</h1>
      <p className="max-w-prose text-lg text-muted-fg">
        Search by specialty, language and date is coming next. You are signed in, and your demo
        patient is ready to book.
      </p>
      <Link href="/" className="self-start text-brand-700 underline underline-offset-4">
        Back to the start page
      </Link>
    </main>
  );
}
