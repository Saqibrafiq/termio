import { Info } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoLoginCards } from '@/features/auth';
import { Logo } from '@/shared/ui/logo';
import { LegalLinks } from '../_components/legal-links';

export const metadata: Metadata = {
  title: 'Try the demo',
  description: 'Explore Termio as a patient or as a doctor. No sign-up, no passwords.',
};

const STATS = [
  { value: '36', label: 'fictional doctors' },
  { value: '3', label: 'cities' },
  { value: '< 1 min', label: 'to book' },
];

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row lg:gap-8 lg:p-4">
      <header className="flex flex-col gap-8 rounded-b-xl bg-hero px-5 pt-4 pb-10 text-on-hero lg:w-140 lg:shrink-0 lg:justify-between lg:rounded-xl lg:p-12">
        <Link href="/" className="self-start rounded-sm focus-visible:outline-on-hero">
          <Logo variant="on-hero" />
        </Link>
        <div className="grid gap-12">
          <div className="grid gap-2">
            <p className="font-display text-3xl leading-tight text-wrap italic">
              Every time you see is really free.
              <span className="max-lg:hidden"> Pick one and you’re done.</span>
            </p>
            <p className="text-sm text-on-hero/85 max-lg:hidden">
              Live availability from 36 fictional practices
            </p>
          </div>
          <dl className="flex gap-12 max-lg:hidden">
            {STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse gap-1">
                <dt className="text-sm text-on-hero/85">{stat.label}</dt>
                <dd className="font-display text-3xl leading-none text-accent-400">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <main
        id="main"
        className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:py-16"
      >
        <div className="grid w-full max-w-140 gap-8">
          <div className="grid gap-4">
            <h1 className="font-display text-3xl leading-tight text-fg sm:text-4xl">
              Welcome to the demo
            </h1>
            <p className="text-lg text-muted-fg">
              No passwords. Pick a role and explore with fictional data. Everything resets nightly.
            </p>
          </div>
          <DemoLoginCards />
          <p className="flex items-start gap-2 text-sm text-muted-fg">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            This is a portfolio demo. Please don’t enter real health information.
          </p>
          <nav aria-label="Legal" className="flex gap-5 text-sm text-muted-fg">
            <LegalLinks className="-my-1 rounded-sm py-1 underline underline-offset-4 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600" />
          </nav>
        </div>
      </main>
    </div>
  );
}
