'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/shared/monitoring/report-client-error';
import { fontVariables } from '@/shared/ui/fonts';
import { ErrorView } from './_components/error-view';
import './globals.css';

/** Replaces the root layout when the layout itself fails, so it brings its own <html>. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    reportClientError(error);
  }, [error]);

  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full bg-surface text-fg">
        <title>Something went wrong · Termio</title>
        <ErrorView error={error} onRetry={retry} />
      </body>
    </html>
  );
}
