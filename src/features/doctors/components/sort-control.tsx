'use client';

import { ArrowUpDown } from 'lucide-react';
import { useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { cn } from '@/shared/lib/cn';
import { IconButton } from '@/shared/ui/icon-button';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { doctorSearchParsers } from '../lib/search-params';
import type { SortOrder } from '../lib/search-options';

const SORT_OPTIONS = [
  { value: 'next', label: 'Next available' },
  { value: 'name', label: 'Name' },
] as const satisfies ReadonlyArray<{ value: SortOrder; label: string }>;

/**
 * Switches the order of the results; the choice is kept in the URL (`?sort=name`). Phones get
 * one compact button that switches to the other order; the heading says which one is active.
 */
export function SortControl() {
  const [isPending, startTransition] = useTransition();
  const [{ sort }, setSearch] = useQueryStates(
    { sort: doctorSearchParsers.sort, page: doctorSearchParsers.page },
    { shallow: false, startTransition, clearOnDefault: true },
  );
  const otherOption = SORT_OPTIONS.find((option) => option.value !== sort) ?? SORT_OPTIONS[0];

  function changeSort(value: SortOrder) {
    void setSearch({ sort: value, page: null });
  }

  return (
    <div className={cn('shrink-0', isPending && 'opacity-70')}>
      <SegmentedControl
        label="Sort by"
        options={SORT_OPTIONS}
        value={sort}
        onValueChange={changeSort}
        className="max-sm:hidden"
      />
      <IconButton
        label={`Sort by ${otherOption.label.toLowerCase()}`}
        icon={<ArrowUpDown strokeWidth={1.75} />}
        onClick={() => changeSort(otherOption.value)}
        className="size-11 sm:hidden"
      />
    </div>
  );
}
