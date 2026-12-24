import { Skeleton } from '@/shared/ui/skeleton';

/** Stands in for the timeline and the side cards while Today loads. */
export function TodaySkeleton() {
  return (
    <div aria-hidden className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Skeleton className="h-160 rounded-xl max-md:h-96" />
      <div className="grid content-start gap-6 max-xl:hidden">
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-36 rounded-lg" />
          <Skeleton className="h-36 rounded-lg" />
        </div>
        <Skeleton className="h-72 rounded-lg" />
      </div>
    </div>
  );
}

/** Stands in for the week grid (large screens) or the agenda (smaller ones). */
export function WeekSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="h-200 rounded-xl max-lg:hidden" />
      <div className="grid gap-4 lg:hidden">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-72 rounded-lg" />
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-48 rounded-lg" />
      </div>
    </div>
  );
}
