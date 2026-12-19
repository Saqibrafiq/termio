'use client';

import { useEffect } from 'react';
import { ErrorView } from './_components/error-view';

export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Logged until error monitoring (Sentry) is added.
    console.error(error);
  }, [error]);

  return <ErrorView error={error} onRetry={retry} />;
}
