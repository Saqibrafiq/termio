import { Search } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/shared/ui';
import { StatusHeader } from './_components/status-header';

export const metadata: Metadata = { title: 'Page not found' };

const DIGITS = [
  { digit: '4', isHighlighted: false },
  { digit: '0', isHighlighted: true },
  { digit: '4', isHighlighted: false },
];

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <StatusHeader />
      <main
        id="main"
        className="flex flex-1 flex-col items-center justify-center gap-6 px-5 pt-8 pb-24 text-center sm:px-8"
      >
        <div aria-hidden className="flex gap-2 sm:gap-4">
          {DIGITS.map(({ digit, isHighlighted }, index) => (
            <span
              key={index}
              // One after another, 140 ms apart: the last digit lands after 600 ms.
              style={{ animationDelay: `${index * 140}ms` }}
              className={
                isHighlighted
                  ? 'grid size-22 place-items-center rounded-full bg-brand-600 font-display text-[3.75rem] text-on-brand [--drop-overshoot:0.5rem] motion-safe:animate-drop-in sm:size-32 sm:text-[5.5rem]'
                  : 'grid size-22 place-items-center rounded-full bg-surface-2 font-display text-[3.75rem] text-muted-fg motion-safe:animate-drop-in sm:size-32 sm:text-[5.5rem]'
              }
            >
              {digit}
            </span>
          ))}
        </div>
        <div className="grid gap-4">
          <h1 className="text-3xl sm:text-4xl">This page took the day off.</h1>
          <p className="text-muted-fg sm:text-lg">
            The link might be old, or the page moved.
            <span className="max-sm:hidden"> Free appointments are still waiting.</span>
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/doctors" className={buttonVariants({ size: 'lg' })}>
            <Search aria-hidden />
            Find a doctor
          </Link>
          <Link href="/" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
            Go to home
          </Link>
        </div>
        <p className="text-sm text-muted-fg max-sm:sr-only">Error 404 · Page not found</p>
      </main>
    </div>
  );
}
