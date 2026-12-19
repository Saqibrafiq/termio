'use client';

import { ArrowRight, CalendarDays, MapPin, Search } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { useDoctorSearch } from '../hooks/use-doctor-search';
import type { DateOption } from '../lib/date-options';
import { CITIES } from '../lib/search-options';
import type { Specialty } from '../api/queries';
import { MobileFilters } from './mobile-filters';

/** "When" choices on top of the plain dates: no time filter, or this week. */
export const ANY_TIME = '';
export const THIS_WEEK = 'this-week';

export function getWhenValue(search: { date: string | null; thisWeek: boolean }): string {
  if (search.date !== null) return search.date;
  return search.thisWeek ? THIS_WEEK : ANY_TIME;
}

export function parseWhenValue(value: string): { date: string | null; thisWeek: boolean } {
  if (value === THIS_WEEK) return { date: null, thisWeek: true };
  return { date: value === ANY_TIME ? null : value, thisWeek: false };
}

function Segment({
  icon,
  label,
  htmlFor,
  className,
  children,
}: {
  icon: ReactNode;
  label: string;
  htmlFor: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-1 items-center gap-3 rounded-full px-4 py-2',
        'focus-within:outline-2 focus-within:outline-brand-600',
        '[&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-brand-700',
        className,
      )}
    >
      {icon}
      <div className="grid min-w-0 flex-1">
        <label htmlFor={htmlFor} className="text-xs font-medium text-fg max-md:sr-only">
          {label}
        </label>
        {children}
      </div>
    </div>
  );
}

const fieldClasses =
  'w-full min-w-0 truncate bg-transparent text-base text-fg outline-none placeholder:text-muted-fg';

/**
 * The hero search: what (name or specialty), where and when, as in the Search bar design.
 * A real GET form, so it also works before JavaScript loads. On phones, where and when move
 * into the filter sheet.
 */
export function SearchBar({
  dateOptions,
  specialties,
}: {
  dateOptions: readonly DateOption[];
  specialties: readonly Specialty[];
}) {
  const { search, updateSearch } = useDoctorSearch();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const city = CITIES.find((candidate) => candidate === form.get('city')) ?? null;
    const when = form.get('date');
    // On phones where and when are hidden but still hold the URL's values (see fieldsKey).
    updateSearch({
      query: String(form.get('query') ?? '').trim(),
      city,
      ...parseWhenValue(typeof when === 'string' ? when : ANY_TIME),
    });
  }

  // Remount the fields when the URL changes elsewhere (chips, Reset, Back), so they show it.
  const fieldsKey = `${search.query}|${search.city}|${getWhenValue(search)}`;

  return (
    <search aria-label="Search doctors" className="grid gap-4">
      <form
        action="/doctors"
        method="get"
        onSubmit={handleSubmit}
        key={fieldsKey}
        className={cn(
          'flex items-center gap-1 rounded-full border border-border bg-surface-raised p-1.5 text-fg shadow-raised',
          'h-14 md:h-18 md:p-2 md:pl-3',
        )}
      >
        <Segment icon={<Search strokeWidth={1.75} />} label="What" htmlFor="doctor-search-query">
          <input
            id="doctor-search-query"
            name="query"
            type="search"
            defaultValue={search.query}
            placeholder="Specialty or doctor name"
            autoComplete="off"
            enterKeyHint="search"
            className={fieldClasses}
          />
        </Segment>
        <span aria-hidden className="h-10 w-px bg-border max-md:hidden" />
        <Segment
          icon={<MapPin strokeWidth={1.75} />}
          label="Where"
          htmlFor="doctor-search-city"
          className="max-md:hidden"
        >
          <select
            id="doctor-search-city"
            name="city"
            defaultValue={search.city ?? ''}
            className={cn(fieldClasses, 'cursor-pointer appearance-none')}
          >
            <option value="">All cities</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </Segment>
        <span aria-hidden className="h-10 w-px bg-border max-md:hidden" />
        <Segment
          icon={<CalendarDays strokeWidth={1.75} />}
          label="When"
          htmlFor="doctor-search-when"
          className="max-md:hidden"
        >
          <select
            id="doctor-search-when"
            name="date"
            defaultValue={getWhenValue(search)}
            className={cn(fieldClasses, 'cursor-pointer appearance-none')}
          >
            <option value={ANY_TIME}>Any date</option>
            <option value={THIS_WEEK}>This week</option>
            {dateOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Segment>
        <button
          type="submit"
          className={cn(
            'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-600 font-medium text-on-brand',
            'transition-[background-color,transform] duration-(--duration-fast) ease-(--ease-out) hover:bg-brand-700 active:scale-[0.98]',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
            'size-11 md:h-14 md:w-auto md:px-6 [&_svg]:size-5',
          )}
        >
          <Search aria-hidden strokeWidth={2} className="max-md:hidden" />
          <ArrowRight aria-hidden strokeWidth={2} className="md:hidden" />
          <span className="max-md:sr-only">Search</span>
        </button>
      </form>
      <MobileFilters dateOptions={dateOptions} specialties={specialties} />
    </search>
  );
}
