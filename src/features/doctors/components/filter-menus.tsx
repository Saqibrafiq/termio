'use client';

import { useState, type ReactNode } from 'react';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@/shared/ui/menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { useDoctorSearch } from '../hooks/use-doctor-search';
import type { DateRange } from '../lib/date-label';
import { CITIES, INSURANCE_TYPES, LANGUAGES, type LanguageCode } from '../lib/search-options';
import { DatePicker } from './date-picker';
import {
  describeFilters,
  getPillProps,
  type FilterDescription,
  type FilterName,
} from './filter-pill';

/** Menu value for "no filter"; Base UI radio groups need a non-null value. */
const ANY = 'any';

function FilterMenu({
  name,
  description,
  openOnLoad,
  children,
}: {
  name: FilterName;
  description: FilterDescription;
  openOnLoad: FilterName | null;
  children: ReactNode;
}) {
  return (
    <Menu defaultOpen={openOnLoad === name}>
      <MenuTrigger {...getPillProps(description)} />
      <MenuContent align="start">{children}</MenuContent>
    </Menu>
  );
}

/** The filter pills with their menus and calendar, once loaded. */
export default function FilterMenus({
  dateRange,
  openOnLoad,
}: {
  dateRange: DateRange;
  /** The pill that was pressed while this was still loading. */
  openOnLoad: FilterName | null;
}) {
  const { search, updateSearch } = useDoctorSearch();
  const [isDateOpen, setIsDateOpen] = useState(openOnLoad === 'date');
  const filters = describeFilters(search, dateRange);

  function toggleLanguage(code: LanguageCode, isChecked: boolean) {
    const others = search.language.filter((selected) => selected !== code);
    updateSearch({ language: isChecked ? [...others, code] : others });
  }

  return (
    <>
      <FilterMenu name="language" description={filters.language} openOnLoad={openOnLoad}>
        {LANGUAGES.map((language) => (
          <MenuCheckboxItem
            key={language.code}
            checked={search.language.includes(language.code)}
            onCheckedChange={(isChecked) => toggleLanguage(language.code, isChecked)}
          >
            {language.label}
          </MenuCheckboxItem>
        ))}
      </FilterMenu>

      <FilterMenu name="insurance" description={filters.insurance} openOnLoad={openOnLoad}>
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
      </FilterMenu>

      <FilterMenu name="city" description={filters.city} openOnLoad={openOnLoad}>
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
      </FilterMenu>

      {/* The Date pill opens quick choices and a calendar; a choice applies at once. */}
      <Popover open={isDateOpen} onOpenChange={setIsDateOpen}>
        <PopoverTrigger {...getPillProps(filters.date)} />
        <PopoverContent aria-label="Choose a date" className="w-88">
          <DatePicker
            value={search.date ?? ''}
            range={dateRange}
            onValueChange={(value) => {
              updateSearch({ date: value === '' ? null : value });
              setIsDateOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </>
  );
}
