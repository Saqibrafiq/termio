'use client';

import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { CircleAlert, Clock } from 'lucide-react';
import * as m from 'motion/react-m';
import Link from 'next/link';
import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { Temporal } from 'temporal-polyfill';
import { CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';
import { cn } from '@/shared/lib/cn';
import { getShortAddress } from '@/shared/lib/short-address';
import {
  formatLongDate,
  formatShortDate,
  formatTime,
  formatTimeZoneCity,
} from '@/shared/lib/format-date-time';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { DURATION } from '@/shared/ui/motion/tokens';
import { TextareaField } from '@/shared/ui/textarea-field';
import { timeChipVariants } from '@/shared/ui/time-chip';
import { bookAppointmentAction } from '../api/actions';
import {
  isSlotTaken,
  type BookAppointmentResult,
  type SlotOption,
} from '../lib/book-appointment-result';
import { REASON_MAX_LENGTH } from '../lib/book-appointment-schema';
import {
  describeFormProblems,
  getDoctorShortName,
  type BookingDoctor,
} from '../lib/booking-details';
import { BookingConfirmation } from './booking-confirmation';

/** Renders the form's heading: `DialogTitle` in the modal, a page heading on `/book`. */
export type BookingTitle = ComponentType<{ children: ReactNode; className?: string }>;

export type BookingFormProps = {
  doctor: BookingDoctor;
  /** The time chosen on the profile. */
  slot: SlotOption;
  /** The profile with this time kept, for "Change". */
  changeHref: string;
  Title: BookingTitle;
  /** Closes the modal. Without it, Cancel links to `cancelHref`. */
  onCancel?: () => void;
  cancelHref: string;
  /** Called once the appointment is booked. */
  onBooked?: () => void;
  className?: string;
};

type BookingState = { result: BookAppointmentResult; submittedStart: string } | null;

const FALLBACK_FAILURE: BookAppointmentResult = {
  ok: false,
  code: 'UNKNOWN',
  message: 'We could not book this time. Please check your connection and try again.',
};

async function submitBooking(_previous: BookingState, formData: FormData): Promise<BookingState> {
  const submittedStart = String(formData.get('slotStart') ?? '');
  try {
    return { result: await bookAppointmentAction(null, formData), submittedStart };
  } catch {
    return { result: FALLBACK_FAILURE, submittedStart };
  }
}

function getLocalDate(start: string, timeZone: string): string {
  return Temporal.Instant.from(start).toZonedDateTimeISO(timeZone).toPlainDate().toString();
}

function formatWeekday(isoDate: string): string {
  return formatShortDate(isoDate).split(' ')[0] ?? '';
}

function SlotSummary({
  doctor,
  start,
  isTaken,
  changeHref,
}: {
  doctor: BookingDoctor;
  start: string;
  isTaken: boolean;
  changeHref: string;
}) {
  const date = getLocalDate(start, doctor.timeZone);
  const time = formatTime(Temporal.Instant.from(start), doctor.timeZone);
  const dateTime = `${formatLongDate(date).replace(' ', ', ')} · ${time}`;
  return (
    <m.div
      // A short shake when the time turns out to be taken (off under reduced motion).
      animate={isTaken ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: DURATION.slow }}
      className={cn(
        'flex items-center gap-4 rounded-md p-4 sm:px-5',
        isTaken ? 'bg-surface-2' : 'bg-brand-50',
      )}
    >
      <div
        aria-hidden
        className="grid w-16 shrink-0 place-items-center gap-0.5 rounded-sm border border-border bg-surface-raised py-2"
      >
        <span className="text-xs font-semibold text-brand-700 uppercase">
          {formatWeekday(date)}
        </span>
        <span className="font-display text-3xl leading-none text-fg">{date.slice(8)}</span>
      </div>
      <div className="grid min-w-0 flex-1 gap-1">
        <p className={cn('font-semibold', isTaken && 'text-muted-fg line-through')}>
          {isTaken && <span className="sr-only">Taken: </span>}
          {dateTime}
        </p>
        <p className="text-sm text-muted-fg">
          {doctor.displayName} · {doctor.specialtyName}
        </p>
        <p className="text-sm text-muted-fg">{getShortAddress(doctor.address, doctor.city)}</p>
      </div>
      {isTaken ? (
        <Badge tone="danger" aria-hidden>
          Taken
        </Badge>
      ) : (
        <Link
          href={changeHref}
          className="shrink-0 rounded-sm font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800"
        >
          Change<span className="sr-only"> time</span>
        </Link>
      )}
    </m.div>
  );
}

function AlternativeTimes({
  alternatives,
  value,
  onValueChange,
  timeZone,
}: {
  alternatives: readonly SlotOption[];
  value: string;
  onValueChange: (start: string) => void;
  timeZone: string;
}) {
  const labelId = useId();
  return (
    <div className="grid gap-3">
      <p id={labelId} className="font-semibold">
        Closest free times
      </p>
      <RadioGroup
        aria-labelledby={labelId}
        value={value}
        onValueChange={(next) => onValueChange(String(next))}
        className="flex flex-wrap gap-2"
      >
        {alternatives.map((alternative) => {
          const date = getLocalDate(alternative.start, timeZone);
          const start = formatTime(Temporal.Instant.from(alternative.start), timeZone);
          const end = formatTime(Temporal.Instant.from(alternative.end), timeZone);
          return (
            <Radio.Root
              key={alternative.start}
              value={alternative.start}
              aria-label={`${formatLongDate(date)}, ${start} to ${end}`}
              className={timeChipVariants({ className: 'px-5' })}
            >
              {formatShortDate(date)} · {start}
            </Radio.Root>
          );
        })}
      </RadioGroup>
      <p className="flex items-center gap-2 text-sm text-muted-fg">
        <Clock aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
        One click selects the time. Times shown in {formatTimeZoneCity(timeZone)} time.
      </p>
    </div>
  );
}

/**
 * The booking form (PLAN §6.4): the chosen time, an optional reason and the cancellation
 * policy. Failed submits show an error summary that takes focus; a time someone else just
 * booked turns into "Pick another time" with the closest free times; success shows the
 * confirmation.
 */
export function BookingForm({
  doctor,
  slot,
  changeHref,
  Title,
  onCancel,
  cancelHref,
  onBooked,
  className,
}: BookingFormProps) {
  const [state, formAction, isPending] = useActionState(submitBooking, null);
  const [reason, setReason] = useState('');
  const [acceptsPolicy, setAcceptsPolicy] = useState(false);
  const [chosenAlternative, setChosenAlternative] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const checkboxErrorId = useId();

  const result = state?.result ?? null;
  const slotTaken = isSlotTaken(result) ? result : null;
  const alternatives = slotTaken?.alternatives ?? [];
  const selectedAlternative =
    alternatives.find((alternative) => alternative.start === chosenAlternative)?.start ??
    alternatives[0]?.start ??
    null;
  const takenStart = slotTaken ? (state?.submittedStart ?? slot.start) : null;
  const bookingStart = slotTaken ? selectedAlternative : slot.start;
  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  const hasFieldErrors = result && !result.ok && result.code === 'VALIDATION';

  // After each answer, move focus to what changed so keyboard and screen reader users follow.
  useEffect(() => {
    if (state) feedbackRef.current?.focus();
    if (state?.result.ok) onBooked?.();
  }, [state, onBooked]);

  if (result?.ok) {
    return (
      <BookingConfirmation
        ref={feedbackRef}
        doctor={doctor}
        appointment={result.data}
        Title={Title}
        className={className}
      />
    );
  }

  const bookingLabel =
    slotTaken && bookingStart
      ? `Book ${formatShortDate(getLocalDate(bookingStart, doctor.timeZone))}, ${formatTime(
          Temporal.Instant.from(bookingStart),
          doctor.timeZone,
        )}`
      : 'Book appointment';
  const problems = hasFieldErrors ? describeFormProblems(fieldErrors) : null;
  const shortName = getDoctorShortName(doctor.displayName);

  return (
    <form action={formAction} noValidate className={cn('grid gap-6', className)}>
      <Title className="pr-10">
        {slotTaken ? 'Pick another time' : 'Confirm your appointment'}
      </Title>

      <input type="hidden" name="doctorSlug" value={doctor.slug} />
      <input type="hidden" name="slotStart" value={bookingStart ?? ''} />

      <div ref={feedbackRef} tabIndex={-1} className="grid gap-6 empty:hidden focus:outline-none">
        {problems && (
          <Alert tone="danger" announce="assertive" title={problems.title}>
            {problems.description}
          </Alert>
        )}
        {slotTaken && (
          <Alert tone="warning" announce="assertive" title={slotTaken.message.replace(/\.$/, '')}>
            {alternatives.length > 0
              ? `Sorry about that. These are the closest free times with ${shortName}.`
              : `Sorry about that. ${shortName} has no other free times in the next two weeks.`}
          </Alert>
        )}
        {result && !result.ok && !slotTaken && !hasFieldErrors && (
          <Alert tone="danger" announce="assertive" title={result.message}>
            {result.code === 'APPOINTMENT_LIMIT_REACHED' && (
              <Link href="/appointments" className="font-semibold text-brand-700 underline">
                View my appointments
              </Link>
            )}
          </Alert>
        )}
      </div>

      <SlotSummary
        doctor={doctor}
        start={takenStart ?? slot.start}
        isTaken={takenStart !== null}
        changeHref={changeHref}
      />

      {slotTaken && alternatives.length > 0 && selectedAlternative && (
        <AlternativeTimes
          alternatives={alternatives}
          value={selectedAlternative}
          onValueChange={setChosenAlternative}
          timeZone={doctor.timeZone}
        />
      )}

      <TextareaField
        label="Reason for visit (optional)"
        name="reason"
        placeholder="e.g. Annual check-up, vaccination, follow-up"
        hint="Please don’t enter health information."
        maxLength={REASON_MAX_LENGTH}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        error={fieldErrors.reason?.[0]}
      />

      <div className="grid gap-2">
        {/* Posted from state: React resets the form after each submit, which would untick the
            checkbox's own hidden input while the box still shows as ticked. */}
        {acceptsPolicy && <input type="hidden" name="acceptsCancellationPolicy" value="on" />}
        <Checkbox
          checked={acceptsPolicy}
          onCheckedChange={setAcceptsPolicy}
          aria-invalid={fieldErrors.acceptsCancellationPolicy ? true : undefined}
          aria-describedby={fieldErrors.acceptsCancellationPolicy ? checkboxErrorId : undefined}
          className={cn(
            'items-start [&>span:first-child]:mt-0.5',
            fieldErrors.acceptsCancellationPolicy && '[&>span:first-child]:border-danger',
          )}
          label={`I understand appointments can be cancelled up to ${CANCELLATION_WINDOW_HOURS} hours before.`}
        />
        {fieldErrors.acceptsCancellationPolicy?.[0] && (
          <p id={checkboxErrorId} className="flex items-start gap-2 pl-8 text-sm text-danger">
            <CircleAlert aria-hidden strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
            {fieldErrors.acceptsCancellationPolicy[0]}
          </p>
        )}
      </div>

      <div className="flex gap-3 border-t border-border pt-6 *:last:flex-1 sm:justify-end sm:*:last:flex-none">
        {onCancel ? (
          <Button variant="secondary" size="lg" onClick={onCancel}>
            Cancel
          </Button>
        ) : (
          <Link href={cancelHref} className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
            Cancel
          </Link>
        )}
        <Button type="submit" size="lg" isLoading={isPending} disabled={!bookingStart}>
          {bookingLabel}
        </Button>
      </div>
    </form>
  );
}
