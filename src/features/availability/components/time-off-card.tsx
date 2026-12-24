'use client';

import { ArrowRight, CalendarDays, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { Temporal } from 'temporal-polyfill';
import { formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { IconButton } from '@/shared/ui/icon-button';
import { Input } from '@/shared/ui/input';
import {
  findBookedInTimeOff,
  findTimeOffError,
  formatTimeOffDates,
  TIME_OFF_REASON_MAX_LENGTH,
  type BookedVisit,
  type NewTimeOff,
  type TimeOffEntry,
} from '../lib/availability-form';
import { DateField } from './date-field';

/** Monday of the week of an instant, in the doctor's time zone (for "Review"). */
function getWeekOf(instant: string, timeZone: string): string {
  const date = Temporal.Instant.from(instant).toZonedDateTimeISO(timeZone).toPlainDate();
  return date.subtract({ days: date.dayOfWeek - 1 }).toString();
}

function describeVisit(visit: BookedVisit, timeZone: string): string {
  const start = Temporal.Instant.from(visit.start);
  const date = start.toZonedDateTimeISO(timeZone).toPlainDate().toString();
  return `${formatShortDate(date)}, ${formatTime(start, timeZone)} · ${visit.patientName.replace(/\s*\(Demo\)$/, '')}`;
}

function TimeOffItem({
  dates,
  reason,
  isNew,
  bookedCount,
  onRemove,
}: {
  dates: string;
  reason: string | null;
  isNew: boolean;
  bookedCount: number;
  onRemove: () => void;
}) {
  return (
    <li className="flex items-center gap-3 rounded-md bg-surface-2 py-3 pr-2 pl-4">
      <CalendarDays aria-hidden strokeWidth={1.75} className="size-5 shrink-0 text-brand-700" />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {dates}
          {isNew && <Badge tone="warning">Not saved yet</Badge>}
        </p>
        {reason && <p className="truncate text-sm text-muted-fg">{reason}</p>}
        {bookedCount > 0 && (
          <p className="text-sm text-accent-700">
            {bookedCount} booked {bookedCount === 1 ? 'appointment' : 'appointments'} inside
          </p>
        )}
      </div>
      <IconButton
        variant="ghost"
        label={`Remove time off ${dates}`}
        icon={<Trash2 strokeWidth={1.75} />}
        onClick={onRemove}
        className="size-11 shrink-0 [&_svg]:size-5"
      />
    </li>
  );
}

/**
 * Saved and new time off with a form to add more. Shows which booked appointments fall inside
 * the days being added; they are never cancelled automatically.
 */
export function TimeOffCard({
  timeOff,
  newTimeOff,
  booked,
  timeZone,
  today,
  onAdd,
  onRemoveSaved,
  onRemoveNew,
}: {
  timeOff: TimeOffEntry[];
  newTimeOff: NewTimeOff[];
  booked: BookedVisit[];
  timeZone: string;
  today: string;
  onAdd: (timeOff: NewTimeOff) => void;
  onRemoveSaved: (id: string) => void;
  onRemoveNew: (index: number) => void;
}) {
  const [draft, setDraft] = useState<NewTimeOff>({ from: '', to: '', reason: '' });
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const reasonId = useId();
  const lastDay = Temporal.PlainDate.from(today).add({ years: 1 }).toString();
  const hasDates = draft.from !== '' && draft.to !== '' && findTimeOffError(draft, today) === null;
  const bookedInside = hasDates ? findBookedInTimeOff(draft, booked, timeZone) : [];

  function handleAdd() {
    const problem = findTimeOffError(draft, today);
    if (problem) {
      setError(problem);
      return;
    }
    onAdd({ ...draft, reason: draft.reason.trim() });
    setDraft({ from: '', to: '', reason: '' });
    setError(null);
  }

  const items = [
    ...timeOff.map((entry) => ({ key: entry.id, entry, isNew: false as const })),
    ...newTimeOff.map((entry, index) => ({
      key: `new-${index}`,
      entry,
      index,
      isNew: true as const,
    })),
  ];

  return (
    <Card className="grid gap-5 p-6 md:p-8">
      <div className="grid gap-1">
        <h2 className="text-2xl">Time off</h2>
        <p className="text-muted-fg">Holidays, training and other days away.</p>
      </div>

      {items.length > 0 && (
        <ul aria-label="Time off" className="grid gap-2">
          {items.map((item) => (
            <TimeOffItem
              key={item.key}
              dates={formatTimeOffDates(item.entry)}
              reason={item.entry.reason || null}
              isNew={item.isNew}
              bookedCount={findBookedInTimeOff(item.entry, booked, timeZone).length}
              onRemove={() => (item.isNew ? onRemoveNew(item.index) : onRemoveSaved(item.entry.id))}
            />
          ))}
        </ul>
      )}

      {/* The fieldset stays a plain block and an inner div does the grid: in Chromium phone
          emulation, taps on the fields inside a grid fieldset landed on the fieldset instead. */}
      <div className="border-t border-border pt-5">
        <fieldset className="min-w-0">
          <legend className="pb-4 text-lg font-medium">Add time off</legend>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <DateField
                label="From"
                value={draft.from}
                today={today}
                min={today}
                max={lastDay}
                isInvalid={error !== null && draft.from === ''}
                describedBy={error ? errorId : undefined}
                onValueChange={(from) => {
                  setDraft((current) => ({
                    ...current,
                    from,
                    to: current.to === '' || current.to < from ? from : current.to,
                  }));
                  setError(null);
                }}
              />
              <DateField
                label="To"
                value={draft.to}
                today={today}
                min={draft.from || today}
                max={lastDay}
                isInvalid={error !== null && draft.to === ''}
                describedBy={error ? errorId : undefined}
                onValueChange={(to) => {
                  setDraft((current) => ({ ...current, to }));
                  setError(null);
                }}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor={reasonId} className="text-sm text-muted-fg">
                Reason (only you see this)
              </label>
              <Input
                id={reasonId}
                value={draft.reason}
                maxLength={TIME_OFF_REASON_MAX_LENGTH}
                placeholder="For example: medical conference"
                onChange={(event) =>
                  setDraft((current) => ({ ...current, reason: event.target.value }))
                }
              />
            </div>
            {error && (
              <p id={errorId} className="text-sm text-danger-700">
                {error}
              </p>
            )}
            {bookedInside.length > 0 && (
              <div className="grid gap-3">
                <Alert
                  tone="warning"
                  announce="polite"
                  title={`${bookedInside.length} booked ${bookedInside.length === 1 ? 'appointment falls' : 'appointments fall'} inside this time off`}
                >
                  <p>They will not be cancelled automatically.</p>
                  <ul className="mt-1 grid gap-0.5">
                    {bookedInside.slice(0, 5).map((visit) => (
                      <li key={visit.id}>{describeVisit(visit, timeZone)}</li>
                    ))}
                    {bookedInside.length > 5 && <li>and {bookedInside.length - 5} more</li>}
                  </ul>
                </Alert>
                <Link
                  href={`/doctor/week?week=${getWeekOf(bookedInside[0]!.start, timeZone)}`}
                  className="flex w-fit items-center gap-2 rounded-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  Review these appointments
                  <ArrowRight aria-hidden strokeWidth={1.75} className="size-4" />
                </Link>
              </div>
            )}
            <Button type="button" variant="secondary" size="lg" onClick={handleAdd}>
              <Plus aria-hidden />
              Add time off
            </Button>
          </div>
        </fieldset>
      </div>
    </Card>
  );
}
