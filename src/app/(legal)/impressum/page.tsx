import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { operator } from '@/shared/config/operator';

export const metadata: Metadata = {
  title: 'Impressum',
  // Findable from every page, but the address should not turn up in search results.
  robots: { index: false },
};

export default function ImpressumPage() {
  if (!operator?.addressLines) notFound();
  return (
    <>
      <div className="grid gap-3">
        <h1 lang="de" className="text-3xl sm:text-4xl">
          Impressum
        </h1>
        <p className="text-muted-fg">Legal notice under § 5 DDG (German Digital Services Act).</p>
      </div>
      <section className="grid gap-3">
        <h2 className="text-2xl">Operator</h2>
        <address className="not-italic">
          {[operator.name, ...operator.addressLines].map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
      </section>
      <section className="grid gap-3">
        <h2 className="text-2xl">Contact</h2>
        <p>
          Email:{' '}
          <a
            href={`mailto:${operator.email}`}
            className="font-medium text-brand-700 underline underline-offset-4"
          >
            {operator.email}
          </a>
        </p>
      </section>
      <p className="text-muted-fg">
        Termio is a personal portfolio project. It is not a medical service, and all doctors,
        practices and appointments are fictional.
      </p>
    </>
  );
}
