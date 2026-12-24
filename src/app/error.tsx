'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/shared/monitoring/report-client-error';
import { ErrorView } from './_components/error-view';

export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    reportClientError(error);
  }, [error]);

  return <ErrorView error={error} onRetry={retry} />;
}
