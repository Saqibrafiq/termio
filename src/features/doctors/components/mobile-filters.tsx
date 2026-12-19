'use client';

import { CalendarDays, Check, MapPin, SlidersHorizontal } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { Select } from '@/shared/ui/select';
import { Sheet, SheetContent, SheetFooterActions } from '@/shared/ui/sheet';
import { Switch } from '@/shared/ui/switch';
import type { Specialty } from '../api/queries';
import { CLEARED_FILTERS, useDoctorSearch } from '../hooks/use-doctor-search';
import { getDateLabel, type DateOption } from '../lib/date-options';
import { countActiveFilters, type DoctorSearch } from '../lib/search-params';
import { CITIES, INSURANCE_TYPES, LANGUAGES } from '../lib/search-options';

type Draft = Pick<
  DoctorSearch,
  'specialty' | 'city' | 'date' | 'language' | 'insurance' | 'thisWeek'
>;

const INSURANCE_OPTIONS = [{ value: 'any', label: 'Any' }, ...INSURANCE_TYPES] as const;

function HeroPill({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-on-hero/10 px-4 text-sm font-medium text-on-hero',
        'transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-on-hero/20',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-hero',
        '[&_svg]:size-4.5 [&_svg]:shrink-0',
      )}
    >
      {children}
    </button>
  );
}

/**
 * Phone filters: pills in the hero open one sheet with every filter. Changes stay a draft
 * until "Show doctors", so the results don't reload behind the sheet on every tap.
 */
export function MobileFilters({
  dateOptions,
  specialties,
}: {
  dateOptions: readonly DateOption[];
  specialties: readonly Specialty[];
}) {
  const { search, updateSearch } = useDoctorSearch();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(search);
  const fieldId = useId();
  const activeCount = countActiveFilters({ ...search, query: '' });

  function openSheet() {
    setDraft(search);
    setIsOpen(true);
  }

  function applyDraft() {
    updateSearch(draft);
    setIsOpen(false);
  }

  function changeDraft(changes: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...changes }));
  }

  const whenLabel = search.date
    ? getDateLabel(search.date, dateOptions)
    : search.thisWeek
      ? 'This week'
      : 'Any date';

  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 md:hidden">
      {/* Named from its content ("Filters 2 active"), so the name contains the visible text. */}
      <HeroPill onClick={openSheet}>
        <SlidersHorizontal aria-hidden strokeWidth={1.75} />
        Filters
        {activeCount > 0 && (
          <>
            {' '}
            <span className="grid size-6 place-items-center rounded-full bg-accent-400 text-xs text-fg">
              {activeCount}
            </span>
            <span className="sr-only"> active</span>
          </>
        )}
      </HeroPill>
      <HeroPill onClick={openSheet}>
        <MapPin aria-hidden strokeWidth={1.75} />
        {search.city ?? 'All cities'}
      </HeroPill>
      <HeroPill onClick={openSheet}>
        <CalendarDays aria-hidden strokeWidth={1.75} />
        {whenLabel}
      </HeroPill>

      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          title="Filters"
          footer={
            <SheetFooterActions>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => setDraft({ ...CLEARED_FILTERS, language: [] })}
              >
                Reset
              </Button>
              <Button size="lg" onClick={applyDraft}>
                Show doctors
              </Button>
            </SheetFooterActions>
          }
        >
          <div className="grid gap-6">
            <div className="grid gap-2">
              <label htmlFor={`${fieldId}-specialty`} className="text-sm font-medium">
                Specialty
              </label>
              <Select
                id={`${fieldId}-specialty`}
                value={draft.specialty ?? ''}
                onChange={(event) => changeDraft({ specialty: event.target.value || null })}
              >
                <option value="">All specialties</option>
                {specialties.map((specialty) => (
                  <option key={specialty.slug} value={specialty.slug}>
                    {specialty.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid gap-2">
              <label htmlFor={`${fieldId}-city`} className="text-sm font-medium">
                City
              </label>
              <Select
                id={`${fieldId}-city`}
                value={draft.city ?? ''}
                onChange={(event) =>
                  changeDraft({ city: CITIES.find((city) => city === event.target.value) ?? null })
                }
              >
                <option value="">All cities</option>
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid gap-2">
              <label htmlFor={`${fieldId}-date`} className="text-sm font-medium">
                Available on
              </label>
              <Select
                id={`${fieldId}-date`}
                value={draft.date ?? ''}
                onChange={(event) => changeDraft({ date: event.target.value || null })}
              >
                <option value="">Any date</option>
                {dateOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>

            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Language</legend>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((language) => {
                  const isSelected = draft.language.includes(language.code);
                  return (
                    <button
                      key={language.code}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        changeDraft({
                          language: isSelected
                            ? draft.language.filter((code) => code !== language.code)
                            : [...draft.language, language.code],
                        })
                      }
                      className={cn(
                        'inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
                        isSelected
                          ? 'border-brand-500 bg-brand-50 font-medium text-brand-700'
                          : 'border-border bg-surface-raised text-fg',
                      )}
                    >
                      {isSelected && <Check aria-hidden strokeWidth={2} className="size-4" />}
                      {language.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-2">
              <span aria-hidden className="text-sm font-medium">
                Insurance
              </span>
              <SegmentedControl
                label="Insurance"
                options={INSURANCE_OPTIONS}
                value={draft.insurance ?? 'any'}
                onValueChange={(value) =>
                  changeDraft({
                    insurance: INSURANCE_TYPES.find((type) => type.value === value)?.value ?? null,
                  })
                }
              />
            </div>

            <Switch
              label="Available this week"
              checked={draft.thisWeek}
              onCheckedChange={(isChecked) => changeDraft({ thisWeek: isChecked })}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
