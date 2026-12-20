import { Skeleton } from '@/shared/ui/skeleton';
import { DOCTORS_PER_PAGE } from '../lib/search-options';

/** Same boxes and gaps as DoctorCard, so results replace it without a layout shift. */
export function DoctorCardSkeleton() {
  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border bg-surface-raised p-6 shadow-soft">
      <div className="flex items-start gap-4">
        <Skeleton className="size-12 rounded-full" />
        <div className="grid flex-1 gap-2 pt-1">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-6 w-4/5" />
      <Skeleton className="h-24 rounded-md" />
      <Skeleton className="h-10 rounded-md" />
    </div>
  );
}

/** Loading state of the results: heading, sort control and one page of cards. */
export function DoctorResultsSkeleton() {
  return (
    <div className="grid gap-6" aria-busy>
      <span className="sr-only">Loading doctors</span>
      <div className="flex items-end justify-between gap-4">
        <div className="grid gap-2">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-5 w-56" />
        </div>
        <Skeleton className="h-11 w-52 rounded-full max-sm:w-11" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: DOCTORS_PER_PAGE }, (_, index) => (
          <DoctorCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
