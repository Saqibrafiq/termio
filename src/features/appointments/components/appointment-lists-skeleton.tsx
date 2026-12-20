import type { ReactNode } from 'react';
import { Skeleton } from '@/shared/ui/skeleton';

function AppointmentCardSkeleton() {
  return (
    <div className="flex gap-4 rounded-lg border border-border bg-surface-raised p-5 shadow-soft sm:gap-6 sm:p-6">
      <Skeleton className="h-20 w-18 rounded-md sm:h-24 sm:w-20" />
      <div className="grid flex-1 content-center gap-3">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-6 w-64 max-w-full" />
        <Skeleton className="h-5 w-52 max-w-full" />
      </div>
      <div className="grid content-between justify-items-end gap-3 max-sm:hidden">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-10 w-36" />
      </div>
    </div>
  );
}

/** Stands in for the tab bar and the first cards while the list loads (same sizes). */
export function AppointmentListsSkeleton({ aside }: { aside?: ReactNode }) {
  return (
    <div className="grid gap-6" aria-busy>
      <span className="sr-only">Loading your appointments</span>
      <Skeleton className="h-12 w-full rounded-full sm:w-90" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-12">
        <div className="grid gap-4">
          <Skeleton className="h-5 w-24" />
          <AppointmentCardSkeleton />
          <AppointmentCardSkeleton />
        </div>
        {aside && <div className="grid gap-6">{aside}</div>}
      </div>
    </div>
  );
}
