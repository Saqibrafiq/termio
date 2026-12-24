import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { getDateLabel, type DateRange } from '../lib/date-label';
import type { DoctorSearch } from '../lib/search-params';
import { getLanguageLabel, INSURANCE_TYPES } from '../lib/search-options';

export type FilterName = 'language' | 'insurance' | 'city' | 'date';

function summarizeLanguages(codes: readonly string[]): string {
  const [first] = codes;
  if (first === undefined) return 'Any';
  const label = getLanguageLabel(first);
  return codes.length === 1 ? label : `${label} +${codes.length - 1}`;
}

/** What each filter pill says for the current search. */
export function describeFilters(search: DoctorSearch, range: DateRange) {
  return {
    language: {
      label: 'Language',
      value: summarizeLanguages(search.language),
      isActive: search.language.length > 0,
    },
    insurance: {
      label: 'Insurance',
      value: INSURANCE_TYPES.find((type) => type.value === search.insurance)?.label ?? 'Any',
      isActive: search.insurance !== null,
    },
    city: { label: 'City', value: search.city ?? 'All', isActive: search.city !== null },
    date: {
      label: 'Date',
      value: search.date === null ? 'Any' : getDateLabel(search.date, range),
      isActive: search.date !== null,
    },
  } satisfies Record<FilterName, FilterDescription>;
}

export type FilterDescription = { label: string; value: string; isActive: boolean };

/** A filter pill's look, shared by the buttons before and after their menus load. */
export function getPillProps({ label, value, isActive }: FilterDescription) {
  return {
    className: cn(
      'inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap',
      'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
      isActive
        ? 'border-brand-500 bg-brand-50 text-brand-700'
        : 'border-border bg-surface-raised text-fg hover:border-brand-500',
    ),
    children: (
      <>
        <span className={isActive ? undefined : 'text-muted-fg'}>{label}</span>{' '}
        <span className="font-medium">{value}</span>
        <ChevronDown aria-hidden strokeWidth={2} className="size-4 text-current opacity-70" />
      </>
    ),
  } satisfies ComponentProps<'button'>;
}
