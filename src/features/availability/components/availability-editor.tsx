'use client';

import { Clock } from 'lucide-react';
import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { Temporal } from 'temporal-polyfill';
import { SLOT_LENGTH_OPTIONS_MINUTES } from '@/shared/config/policies';
import type { ActionFailure } from '@/shared/lib/action-result';
import { getMainFocusTarget } from '@/shared/lib/move-focus';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Select } from '@/shared/ui/select';
import { toast } from '@/shared/ui/toaster';
import { saveAvailabilityAction } from '../api/actions';
import {
  countSlotsOnFullDay,
  describeChanges,
  findHoursErrors,
  hasHoursChanged,
  previewAvailabilityChange,
  type AvailabilityDraft,
  type AvailabilitySettings,
  type DayHours,
  type HoursError,
} from '../lib/availability-form';
import { DayHoursRow, getHoursFieldId } from './day-hours-row';
import { TimeOffCard } from './time-off-card';

const NETWORK_FAILURE: ActionFailure = {
  ok: false,
  code: 'UNKNOWN',
  message: 'We could not save your changes. Please check your connection and try again.',
};

function toDraft(settings: AvailabilitySettings): AvailabilityDraft {
  return {
    days: settings.days,
    slotMinutes: settings.slotMinutes,
    newTimeOff: [],
    removedTimeOffIds: [],
  };
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** "removes 6 free times · adds 2", or "" when free times stay the same. */
function describeImpact({
  removedFreeSlots,
  addedFreeSlots,
}: ReturnType<typeof previewAvailabilityChange>) {
  const parts: string[] = [];
  if (removedFreeSlots > 0)
    parts.push(`removes ${countLabel(removedFreeSlots, 'free time', 'free times')}`);
  if (addedFreeSlots > 0)
    parts.push(`adds ${countLabel(addedFreeSlots, 'free time', 'free times')}`);
  return parts.join(' · ');
}

function AppointmentLengthCard({
  value,
  slotsOnFullDay,
  onChange,
}: {
  value: number;
  slotsOnFullDay: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <Card className="grid gap-4 p-6 md:p-8">
      <h2 className="text-2xl">Appointment length</h2>
      <div className="grid gap-2">
        <label htmlFor={id} className="font-medium">
          Slot length
        </label>
        <div className="relative">
          <Clock
            aria-hidden
            strokeWidth={1.75}
            className="pointer-events-none absolute top-1/2 left-4 z-10 size-5 -translate-y-1/2 text-muted-fg"
          />
          <Select
            id={id}
            value={value}
            aria-describedby={`${id}-hint`}
            onChange={(event) => onChange(Number(event.target.value))}
            className="[&_select]:pl-12"
          >
            {SLOT_LENGTH_OPTIONS_MINUTES.map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} minutes
              </option>
            ))}
          </Select>
        </div>
        <p id={`${id}-hint`} className="text-sm text-muted-fg">
          About {countLabel(slotsOnFullDay, 'bookable slot', 'bookable slots')} on a full day.
        </p>
      </div>
    </Card>
  );
}

/**
 * The availability editor, as in the Availability design: weekly hours, appointment length and
 * time off, saved together from the unsaved-changes bar. Changes apply to new bookings only;
 * booked appointments are never touched.
 */
export function AvailabilityEditor({
  settings,
  now,
}: {
  settings: AvailabilitySettings;
  /** When the page was rendered (ISO instant), for the free-times preview. */
  now: string;
}) {
  const [draft, setDraft] = useState(() => toDraft(settings));
  const [expandedDays, setExpandedDays] = useState<number[]>([]);
  const [failure, setFailure] = useState<{ message: string; errors: HoursError[] } | null>(null);
  const [isSaving, startSaving] = useTransition();
  const summaryRef = useRef<HTMLDivElement>(null);

  const changes = describeChanges(settings, draft);
  const isDirty = changes.length > 0;
  const hoursErrors = findHoursErrors(draft.days);
  const impact = isDirty
    ? describeImpact(
        previewAvailabilityChange({ settings, draft, now: Temporal.Instant.from(now) }),
      )
    : '';
  const visibleTimeOff = settings.timeOff.filter(
    (entry) => !draft.removedTimeOffIds.includes(entry.id),
  );

  useEffect(() => {
    if (failure) summaryRef.current?.focus();
  }, [failure]);

  useEffect(() => {
    if (!isDirty) return;
    // Leaving the page with unsaved changes asks first.
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  function updateDay(next: DayHours) {
    setDraft((current) => ({
      ...current,
      days: current.days.map((day) => (day.weekday === next.weekday ? next : day)),
    }));
  }

  function setExpanded(weekday: number, isExpanded: boolean) {
    setExpandedDays((current) =>
      isExpanded ? [...current, weekday] : current.filter((day) => day !== weekday),
    );
  }

  function handleDiscard() {
    // The unsaved-changes bar goes away, and its buttons with it.
    getMainFocusTarget()?.focus({ preventScroll: true });
    setDraft(toDraft(settings));
    setFailure(null);
  }

  function handleSave() {
    if (hoursErrors.length > 0) {
      setExpandedDays((current) => [
        ...new Set([...current, ...hoursErrors.map((e) => e.weekday)]),
      ]);
      setFailure({
        message: `Please fix ${countLabel(hoursErrors.length, 'problem', 'problems')} before saving.`,
        errors: hoursErrors,
      });
      return;
    }
    startSaving(async () => {
      const result = await saveAvailabilityAction({
        slotMinutes: draft.slotMinutes,
        weeklyHours: hasHoursChanged(settings.days, draft.days) ? draft.days : null,
        newTimeOff: draft.newTimeOff,
        removedTimeOffIds: draft.removedTimeOffIds,
      }).catch(() => NETWORK_FAILURE);
      if (!result.ok) {
        setFailure({ message: result.message, errors: [] });
        return;
      }
      getMainFocusTarget()?.focus({ preventScroll: true });
      setFailure(null);
      toast.success('Availability saved', {
        description: impact
          ? `This ${impact}. Booked appointments stay as they are.`
          : 'Booked appointments stay as they are.',
      });
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      {failure && (
        <div ref={summaryRef} tabIndex={-1} className="focus:outline-none">
          <Alert tone="danger" title={failure.message} announce="assertive">
            {failure.errors.length > 0 && (
              <ul className="mt-1 grid gap-1">
                {failure.errors.map((error) => (
                  <li key={`${error.weekday}-${error.rangeIndex}-${error.field}`}>
                    <a
                      href={`#${getHoursFieldId(error.weekday, error.rangeIndex, error.field)}`}
                      className="underline underline-offset-2"
                    >
                      {error.message}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Alert>
        </div>
      )}

      {/* Two columns only from xl: below that the weekly hours column would be too narrow. */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:grid-rows-[auto_1fr] xl:items-start">
        <div className="min-w-0 xl:col-start-2 xl:row-start-1">
          <AppointmentLengthCard
            value={draft.slotMinutes}
            slotsOnFullDay={countSlotsOnFullDay(draft.days, draft.slotMinutes)}
            onChange={(slotMinutes) => setDraft((current) => ({ ...current, slotMinutes }))}
          />
        </div>

        <Card className="grid min-w-0 grid-cols-1 gap-2 p-6 md:p-8 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <h2 className="text-2xl">Weekly hours</h2>
          <p className="text-muted-fg max-md:hidden">
            Patients can book inside these hours. Times in{' '}
            {settings.timeZone.split('/').at(-1)?.replaceAll('_', ' ')} time.
          </p>
          <ul aria-label="Weekly hours" className="@container border-t border-border">
            {draft.days.map((day) => (
              <DayHoursRow
                key={day.weekday}
                day={day}
                errors={hoursErrors.filter((error) => error.weekday === day.weekday)}
                isExpanded={expandedDays.includes(day.weekday)}
                onExpandedChange={(isExpanded) => setExpanded(day.weekday, isExpanded)}
                onChange={updateDay}
              />
            ))}
          </ul>
        </Card>

        <div className="min-w-0 xl:col-start-2">
          <TimeOffCard
            timeOff={visibleTimeOff}
            newTimeOff={draft.newTimeOff}
            booked={settings.booked}
            timeZone={settings.timeZone}
            today={settings.today}
            onAdd={(timeOff) =>
              setDraft((current) => ({ ...current, newTimeOff: [...current.newTimeOff, timeOff] }))
            }
            onRemoveSaved={(id) =>
              setDraft((current) => ({
                ...current,
                removedTimeOffIds: [...current.removedTimeOffIds, id],
              }))
            }
            onRemoveNew={(index) =>
              setDraft((current) => ({
                ...current,
                newTimeOff: current.newTimeOff.filter((_, at) => at !== index),
              }))
            }
          />
        </div>
      </div>

      {/* Always there, so screen readers notice the text changing. */}
      <p aria-live="polite" className="sr-only">
        {isDirty && `Not saved yet: ${changes.join(', ')}.`}
      </p>
      {isDirty && (
        <section
          aria-label="Unsaved changes"
          data-unsaved-bar
          className="fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-3xl items-center gap-3 rounded-xl bg-fg py-2.5 pr-2.5 pl-5 text-surface shadow-raised md:bottom-6 md:left-64 md:mr-auto md:ml-auto"
        >
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-accent-400" />
          <p className="min-w-0 flex-1 text-sm md:text-base">
            <span className="font-medium">Unsaved changes</span>
            <span className="max-md:hidden">
              {' '}
              · {changes.join(', ')}
              {impact && ` · ${impact}`}
            </span>
          </p>
          <Button
            type="button"
            variant="ghost"
            onClick={handleDiscard}
            disabled={isSaving}
            className="text-surface hover:bg-surface/10 active:bg-surface/15 max-md:hidden"
          >
            Discard
          </Button>
          <Button
            type="button"
            size="lg"
            isLoading={isSaving}
            onClick={handleSave}
            className="bg-accent-400 text-on-accent hover:bg-accent-400/90 active:bg-accent-400/80"
          >
            <span className="md:hidden">Save</span>
            <span className="max-md:hidden">Save changes</span>
          </Button>
        </section>
      )}
    </div>
  );
}
