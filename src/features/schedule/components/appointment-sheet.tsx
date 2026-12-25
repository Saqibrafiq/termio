'use client';

import { Check } from 'lucide-react';
import { useId, useRef, useState, useTransition, type FormEvent } from 'react';
import { Temporal } from 'temporal-polyfill';
import {
  formatFullDate,
  formatLongDate,
  formatShortDate,
  formatTime,
} from '@/shared/lib/format-date-time';
import { getMainFocusTarget } from '@/shared/lib/move-focus';
import { Alert } from '@/shared/ui/alert';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Select } from '@/shared/ui/select';
import { Sheet, SheetContent } from '@/shared/ui/sheet';
import { TextareaField } from '@/shared/ui/textarea-field';
import { toast } from '@/shared/ui/toaster';
import { cancelAppointmentAsDoctorAction } from '../api/actions';
import type { DoctorCancelResult } from '../api/cancel-appointment-as-doctor';
import { formatMinute } from '../lib/build-schedule';
import {
  DOCTOR_CANCEL_MESSAGE_MAX_LENGTH,
  DOCTOR_CANCEL_REASONS,
  type DoctorCancelReason,
} from '../lib/doctor-cancel-schema';
import type { ScheduleEntry } from '../lib/schedule-types';
import { useOpenAppointment } from '../hooks/use-open-appointment';

const CONNECTION_FAILURE: DoctorCancelResult = {
  ok: false,
  code: 'UNKNOWN',
  message: 'We could not cancel this appointment. Please check your connection and try again.',
};

function getLocalDate(instant: string, timeZone: string): string {
  return Temporal.Instant.from(instant).toZonedDateTimeISO(timeZone).toPlainDate().toString();
}

function getFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-3.5">
      <dt className="text-muted-fg">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function StatusBadge({ entry }: { entry: ScheduleEntry }) {
  if (entry.state === 'done') return <Badge>Done</Badge>;
  return (
    <Badge tone="brand">
      <Check aria-hidden strokeWidth={2} />
      Confirmed
    </Badge>
  );
}

function CancelForm({
  entry,
  onCancelled,
  onKeep,
}: {
  entry: ScheduleEntry;
  onCancelled: () => void;
  onKeep: () => void;
}) {
  const [reason, setReason] = useState<DoctorCancelReason>('unavailable');
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState<Extract<DoctorCancelResult, { ok: false }> | null>(null);
  const [isPending, startTransition] = useTransition();
  const errorRef = useRef<HTMLDivElement>(null);
  const reasonId = useId();
  const firstName = getFirstName(entry.patientName);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      let result: DoctorCancelResult;
      try {
        result = await cancelAppointmentAsDoctorAction({
          appointmentId: entry.id,
          reason,
          message,
        });
      } catch {
        result = CONNECTION_FAILURE;
      }
      if (result.ok) {
        toast.success('Appointment cancelled', {
          description: result.data.hasChanged
            ? `${firstName} will be emailed.`
            : 'It was already cancelled.',
        });
        onCancelled();
        return;
      }
      setFailure(result);
      requestAnimationFrame(() => errorRef.current?.focus());
    });
  }

  const messageError = failure?.fieldErrors?.message?.[0];
  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={`${reasonId}-title`}
      className="grid gap-5 rounded-lg border border-border p-5"
    >
      <h3 id={`${reasonId}-title`} className="text-lg font-medium text-danger-700">
        Cancel with reason
      </h3>
      {failure && (
        <div ref={errorRef} tabIndex={-1} className="focus:outline-none">
          <Alert tone="danger" title={failure.message} announce="assertive" />
        </div>
      )}
      <div className="grid gap-2">
        <label htmlFor={reasonId} className="font-semibold">
          Reason
        </label>
        <Select
          id={reasonId}
          value={reason}
          onChange={(event) => setReason(event.target.value as DoctorCancelReason)}
        >
          {Object.entries(DOCTOR_CANCEL_REASONS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      <TextareaField
        label="Message to the patient (optional)"
        hint="Visible to the patient. No medical details."
        maxLength={DOCTOR_CANCEL_MESSAGE_MAX_LENGTH}
        rows={3}
        value={message}
        error={messageError}
        onChange={(event) => setMessage(event.target.value)}
      />
      <Alert title={`${firstName} will be emailed`}>
        They get your message and a link to book a new time.
      </Alert>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:*:flex-1">
        <Button type="button" variant="secondary" size="lg" onClick={onKeep}>
          Keep appointment
        </Button>
        <Button type="submit" variant="danger" size="lg" isLoading={isPending}>
          Cancel appointment
        </Button>
      </div>
    </form>
  );
}

/**
 * Details of the appointment named in `?appointment=` (side sheet on larger screens, bottom
 * sheet on phones), and "Cancel with reason" while it hasn't started.
 */
export function AppointmentSheet({
  entries,
  timeZone,
  now,
}: {
  entries: ScheduleEntry[];
  timeZone: string;
  /** When the page was rendered (ISO instant); appointments that started can't be cancelled. */
  now: string;
}) {
  const [openId, setOpenId] = useOpenAppointment();
  const entry = entries.find((item) => item.id === openId) ?? null;
  // Keeps the last appointment on screen while the sheet slides out.
  const [shown, setShown] = useState<ScheduleEntry | null>(entry);
  if (entry && entry !== shown) setShown(entry);

  const hasCancelledRef = useRef(false);
  const close = () => void setOpenId(null);
  function handleCancelled() {
    hasCancelledRef.current = true;
    close();
  }
  const canCancel =
    shown !== null &&
    shown.status === 'booked' &&
    Temporal.Instant.compare(Temporal.Instant.from(shown.start), Temporal.Instant.from(now)) > 0;

  return (
    <Sheet open={entry !== null} onOpenChange={(isOpen) => !isOpen && close()}>
      <SheetContent
        title="Appointment"
        // A cancelled appointment leaves the schedule, and its button with it.
        finalFocus={() => {
          const target = hasCancelledRef.current ? getMainFocusTarget() : true;
          hasCancelledRef.current = false;
          return target;
        }}
      >
        {shown && (
          <div className="grid gap-6">
            <div className="flex items-start gap-4">
              <Avatar name={shown.patientName} size="lg" />
              <div className="grid min-w-0 flex-1 gap-1">
                <p className="font-display text-2xl">{shown.patientName}</p>
                <p className="text-muted-fg">
                  {formatLongDate(getLocalDate(shown.start, timeZone))} · {shown.time} –{' '}
                  {formatMinute(shown.endMinute)}
                </p>
              </div>
              <StatusBadge entry={shown} />
            </div>
            <dl className="divide-y divide-border rounded-md bg-surface-2">
              <DetailRow label="Reason">{shown.reason ?? 'Not given'}</DetailRow>
              <DetailRow label="Booked">
                Online · {formatShortDate(getLocalDate(shown.bookedAt, timeZone))},{' '}
                {formatTime(Temporal.Instant.from(shown.bookedAt), timeZone)}
              </DetailRow>
              <DetailRow label="Earlier visits">
                {shown.lastVisitAt
                  ? `${shown.earlierVisits} · last on ${formatFullDate(getLocalDate(shown.lastVisitAt, timeZone)).replace(/^\w+, /, '')}`
                  : 'First visit'}
              </DetailRow>
            </dl>
            {canCancel && (
              <CancelForm
                key={shown.id}
                entry={shown}
                onCancelled={handleCancelled}
                onKeep={close}
              />
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
