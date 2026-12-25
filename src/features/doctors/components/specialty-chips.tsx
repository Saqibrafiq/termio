import { LayoutGrid } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import type { Specialty } from '../api/queries';
import { getDoctorSearchHref, type DoctorSearch } from '../lib/search-params';
import { SpecialtyChipLink } from './specialty-chip-link';
import { SpecialtyIcon } from './specialty-icon';

const chipClasses = cn(
  'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap',
  'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
  'border-border bg-surface-raised text-fg hover:border-brand-500 hover:bg-brand-50',
  'aria-[current=true]:border-fg aria-[current=true]:bg-fg aria-[current=true]:text-surface',
  '[&_svg]:size-4.5 [&_svg]:shrink-0',
);

/** One-tap specialty filter. Links, so it works before JavaScript loads and keeps history. */
export function SpecialtyChips({
  specialties,
  search,
}: {
  specialties: readonly Specialty[];
  search: DoctorSearch;
}) {
  return (
    <nav aria-label="Specialties" className="-mx-5 overflow-x-auto px-5 sm:-mx-8 sm:px-8">
      <ul className="flex w-max gap-2 py-1">
        <li>
          <SpecialtyChipLink
            href={getDoctorSearchHref(search, { specialty: null })}
            aria-current={search.specialty === null ? 'true' : undefined}
            className={chipClasses}
          >
            <LayoutGrid aria-hidden strokeWidth={1.75} />
            All
          </SpecialtyChipLink>
        </li>
        {specialties.map((specialty) => (
          <li key={specialty.slug}>
            <SpecialtyChipLink
              href={getDoctorSearchHref(search, { specialty: specialty.slug })}
              aria-current={search.specialty === specialty.slug ? 'true' : undefined}
              className={chipClasses}
            >
              <SpecialtyIcon slug={specialty.slug} />
              {specialty.name}
            </SpecialtyChipLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
