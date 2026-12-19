'use client';

import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@/shared/ui/menu';
import { Switch } from '@/shared/ui/switch';
import { CLEARED_FILTERS, useDoctorSearch } from '../hooks/use-doctor-search';
import { getDateLabel, type DateOption } from '../lib/date-options';
import { countActiveFilters } from '../lib/search-params';
import {
  CITIES,
  getLanguageLabel,
  INSURANCE_TYPES,
  LANGUAGES,
  type LanguageCode,
} from '../lib/search-options';

/** Menu value for "no filter"; Base UI radio groups need a non-null value. */
const ANY = 'any';

function FilterPill({
  label,
  value,
  isActive,
  contentClassName,
  children,
}: {
  label: string;
  value: string;
  isActive: boolean;
  contentClassName?: string;
  children: ReactNode;
}) {
  return (
    <Menu>
      <MenuTrigger
        className={cn(
          'inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap',
          'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
          isActive
            ? 'border-brand-500 bg-brand-50 text-brand-700'
            : 'border-border bg-surface-raised text-fg hover:border-brand-500',
        )}
      >
        <span className={isActive ? undefined : 'text-muted-fg'}>{label}</span>{' '}
        <span className="font-medium">{value}</span>
        <ChevronDown aria-hidden strokeWidth={2} className="size-4 text-current opacity-70" />
      </MenuTrigger>
      <MenuContent align="start" className={contentClassName}>
        {children}
      </MenuContent>
    </Menu>
  );
}

function summarizeLanguages(codes: readonly string[]): string {
  const [first] = codes;
  if (first === undefined) return 'Any';
  const label = getLanguageLabel(first);
  return codes.length === 1 ? label : `${label} +${codes.length - 1}`;
}

/** Desktop filters under the results heading. Each change applies at once and is undoable with Back. */
export function FilterBar({ dateOptions }: { dateOptions: readonly DateOption[] }) {
  const { search, updateSearch } = useDoctorSearch();

  function toggleLanguage(code: LanguageCode, isChecked: boolean) {
    const others = search.language.filter((selected) => selected !== code);
    updateSearch({ language: isChecked ? [...others, code] : others });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 max-md:hidden">
      <FilterPill
        label="Language"
        value={summarizeLanguages(search.language)}
        isActive={search.language.length > 0}
      >
        {LANGUAGES.map((language) => (
          <MenuCheckboxItem
            key={language.code}
            checked={search.language.includes(language.code)}
            onCheckedChange={(isChecked) => toggleLanguage(language.code, isChecked)}
          >
            {language.label}
          </MenuCheckboxItem>
        ))}
      </FilterPill>

      <FilterPill
        label="Insurance"
        value={INSURANCE_TYPES.find((type) => type.value === search.insurance)?.label ?? 'Any'}
        isActive={search.insurance !== null}
      >
        <MenuRadioGroup
          value={search.insurance ?? ANY}
          onValueChange={(value: string) =>
            updateSearch({
              insurance: INSURANCE_TYPES.find((type) => type.value === value)?.value ?? null,
            })
          }
        >
          <MenuRadioItem value={ANY}>Any insurance</MenuRadioItem>
          {INSURANCE_TYPES.map((type) => (
            <MenuRadioItem key={type.value} value={type.value}>
              {type.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </FilterPill>

      <FilterPill label="City" value={search.city ?? 'All'} isActive={search.city !== null}>
        <MenuRadioGroup
          value={search.city ?? ANY}
          onValueChange={(value: string) =>
            updateSearch({ city: CITIES.find((city) => city === value) ?? null })
          }
        >
          <MenuRadioItem value={ANY}>All cities</MenuRadioItem>
          {CITIES.map((city) => (
            <MenuRadioItem key={city} value={city}>
              {city}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </FilterPill>

      <FilterPill
        label="Date"
        value={search.date === null ? 'Any' : getDateLabel(search.date, dateOptions)}
        isActive={search.date !== null}
        contentClassName="max-h-80 overflow-y-auto"
      >
        <MenuRadioGroup
          value={search.date ?? ANY}
          onValueChange={(value: string) => updateSearch({ date: value === ANY ? null : value })}
        >
          <MenuRadioItem value={ANY}>Any date</MenuRadioItem>
          {dateOptions.map((option) => (
            <MenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </FilterPill>

      <div className="ml-auto flex items-center gap-4">
        <Switch
          label="Available this week"
          checked={search.thisWeek}
          onCheckedChange={(isChecked) => updateSearch({ thisWeek: isChecked })}
        />
        <Button
          variant="ghost"
          size="sm"
          disabled={countActiveFilters(search) === 0}
          onClick={() => updateSearch(CLEARED_FILTERS)}
        >
          Reset
        </Button>
      </div>
    </div>
  );
}
