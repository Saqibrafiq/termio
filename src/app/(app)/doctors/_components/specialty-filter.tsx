import type { SearchParams } from 'nuqs/server';
import { loadDoctorSearch, SpecialtyChips } from '@/features/doctors';
import { listSpecialties } from '@/features/doctors/server';
import { Skeleton } from '@/shared/ui/skeleton';

export async function SpecialtyFilter({ searchParams }: { searchParams: Promise<SearchParams> }) {
  // Read the URL first: it makes this part request-time, so the build never queries the database.
  const search = loadDoctorSearch(await searchParams);
  const specialties = await listSpecialties();
  return <SpecialtyChips specialties={specialties} search={search} />;
}

export function SpecialtyFilterSkeleton() {
  return (
    <div className="flex gap-2 overflow-hidden py-1">
      {[80, 168, 136, 144, 152].map((width) => (
        <Skeleton key={width} className="h-11 shrink-0 rounded-full" style={{ width }} />
      ))}
    </div>
  );
}
