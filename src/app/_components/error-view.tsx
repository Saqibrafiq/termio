'use client';

import { CircleAlert, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Button, buttonVariants } from '@/shared/ui';
import { StatusHeader } from './status-header';

function getErrorReference(error: unknown): string | undefined {
  if (error instanceof Error && 'digest' in error && typeof error.digest === 'string') {
    return error.digest;
  }
  return undefined;
}

export type ErrorViewProps = {
  error: unknown;
  onRetry: () => void;
};

/**
 * Full-page error, as in the Error design. The heading takes focus so screen-reader users
 * hear what happened; the reference lets support match the server log.
 */
export function ErrorView({ error, onRetry }: ErrorViewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reference = getErrorReference(error);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <StatusHeader />
      <main id="main" className="flex flex-1 items-center justify-center px-5 pt-8 pb-24 sm:px-8">
        <div className="grid w-full max-w-150 justify-items-center gap-6 text-center sm:rounded-lg sm:border sm:border-border sm:bg-surface-raised sm:px-12 sm:py-12 sm:shadow-soft">
          <div
            aria-hidden
            className="grid size-20 place-items-center rounded-lg bg-danger-50 text-danger"
          >
            <CircleAlert strokeWidth={1.75} className="size-8" />
          </div>
          <div className="grid gap-4">
            <h1 ref={headingRef} tabIndex={-1} className="text-3xl outline-none sm:text-4xl">
              Something went wrong
            </h1>
            <p className="text-muted-fg sm:text-lg">
              We couldn’t load this page. Your appointments are safe
              <span className="max-sm:hidden"> and nothing was booked or cancelled</span>.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button size="lg" onClick={onRetry}>
              <RotateCw aria-hidden />
              Try again
            </Button>
            <Link href="/" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
              Go to home
            </Link>
          </div>
          {reference && (
            <p className="rounded-sm bg-surface-2 px-3 py-1 text-sm text-muted-fg">
              Reference: {reference}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
