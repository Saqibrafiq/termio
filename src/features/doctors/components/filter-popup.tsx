'use client';

import { LazyMenu, MenuCheckboxItem, MenuRadioGroup, MenuRadioItem } from '@/shared/ui/menu';
import { LazyPopover } from '@/shared/ui/popover';
import type { LazyPopupState } from '@/shared/ui/use-lazy-popup';
import { useDoctorSearch } from '../hooks/use-doctor-search';
import type { DateRange } from '../lib/date-label';
import { CITIES, INSURANCE_TYPES, LANGUAGES, type LanguageCode } from '../lib/search-options';
import { DatePicker } from './date-picker';

/** Menu value for "no filter"; Base UI radio groups need a non-null value. */
const ANY = 'any';

export type FilterName = 'language' | 'insurance' | 'city' | 'date';

function LanguageItems() {
  const { search, updateSearch } = useDoctorSearch();

  function toggleLanguage(code: LanguageCode, isChecked: boolean) {
    const others = search.language.filter((selected) => selected !== code);
    updateSearch({ language: isChecked ? [...others, code] : others });
  }

  return LANGUAGES.map((language) => (
    <MenuCheckboxItem
      key={language.code}
      checked={search.language.includes(language.code)}
      onCheckedChange={(isChecked) => toggleLanguage(language.code, isChecked)}
    >
      {language.label}
    </MenuCheckboxItem>
  ));
}

function InsuranceItems() {
  const { search, updateSearch } = useDoctorSearch();
  return (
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
  );
}

function CityItems() {
  const { search, updateSearch } = useDoctorSearch();
  return (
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
  );
}

/** Quick choices and a calendar; a choice applies at once. */
function DatePopover({ popup, range }: { popup: LazyPopupState; range: DateRange }) {
  const { search, updateSearch } = useDoctorSearch();
  return (
    <LazyPopover popup={popup} aria-label="Choose a date" className="w-88">
      <DatePicker
        value={search.date ?? ''}
        range={range}
        onValueChange={(value) => {
          updateSearch({ date: value === '' ? null : value });
          popup.onOpenChange(false);
        }}
      />
    </LazyPopover>
  );
}

const MENU_ITEMS = { language: LanguageItems, insurance: InsuranceItems, city: CityItems };

/** The menu or calendar of a filter pill; loaded on first use. */
export default function FilterPopup({
  name,
  popup,
  dateRange,
}: {
  name: FilterName;
  popup: LazyPopupState;
  dateRange: DateRange;
}) {
  if (name === 'date') return <DatePopover popup={popup} range={dateRange} />;
  const Items = MENU_ITEMS[name];
  return (
    <LazyMenu popup={popup} align="start">
      <Items />
    </LazyMenu>
  );
}
