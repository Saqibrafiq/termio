'use client';

import {
  CalendarDays,
  CalendarPlus,
  Check,
  Clock,
  Info,
  MapPin,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode, Ref } from 'react';
import { Temporal } from 'temporal-polyfill';
import { DEMO_OUTBOX_PATH, getAppointmentCalendarPath } from '@/shared/lib/app-paths';
import { cn } from '@/shared/lib/cn';
import {
  formatFullDate,
  formatShortDate,
  formatTime,
  formatTimeZoneCity,
} from '@/shared/lib/format-date-time';
import { buttonVariants } from '@/shared/ui/button';
import type { BookedAppointment } from '../lib/book-appointment-result';
import { getFreeCancellationDeadline, type BookingDoctor } from '../lib/booking-details';
import type { BookingTitle } from './booking-form';

export type BookingConfirmationProps = {
  doctor: BookingDoctor;
  appointment: BookedAppointment;
  Title: BookingTitle;
  /** Receives focus when the confirmation appears. */
  ref?: Ref<HTMLDivElement>;
  className?: string;
};

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[1.5rem_5.5rem_minmax(0,1fr)] items-center gap-x-3 px-4 py-4 sm:px-6">
      <Icon aria-hidden strokeWidth={1.75} className="size-5 text-brand-700" />
      <dt className="text-muted-fg">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

/** "You're booked." with the appointment details and what to do next. */
export function BookingConfirmation({
  doctor,
  appointment,
  Title,
  ref,
  className,
}: BookingConfirmationProps) {
  const start = Temporal.Instant.from(appointment.start);
  const end = Temporal.Instant.from(appointment.end);
  const zoned = start.toZonedDateTimeISO(doctor.timeZone);
  const deadline = getFreeCancellationDeadline(start);
  const deadlineDate = deadline.toZonedDateTimeISO(doctor.timeZone).toPlainDate().toString();

  return (
    <div className={cn('grid gap-6', className)}>
      <div
        ref={ref}
        tabIndex={-1}
        className="grid justify-items-center gap-3 text-center focus:outline-none"
      >
        <div aria-hidden className="relative grid size-20 place-items-center">
          <span className="absolute inset-0 rounded-full bg-brand-50 motion-safe:animate-spread-in" />
          <span className="relative grid size-13 place-items-center rounded-full bg-brand-600 text-on-brand motion-safe:animate-pop-in">
            <Check strokeWidth={2.5} className="size-6 motion-safe:animate-pop-in-late" />
          </span>
        </div>
        <Title className="text-3xl sm:text-4xl">You’re booked.</Title>
        <p className="max-w-100 text-muted-fg">
          We’ve saved your appointment and sent a confirmation email. In this demo, emails go to
          your{' '}
          <Link
            href={DEMO_OUTBOX_PATH}
            className="rounded-sm font-medium text-brand-700 underline underline-offset-4 hover:text-brand-800"
          >
            demo outbox
          </Link>
          .
        </p>
      </div>

      <dl className="divide-y divide-border rounded-md border border-border">
        <DetailRow icon={CalendarDays} label="Date">
          {formatFullDate(zoned.toPlainDate().toString())}
        </DetailRow>
        <DetailRow icon={Clock} label="Time">
          {formatTime(start, doctor.timeZone)} – {formatTime(end, doctor.timeZone)} (
          {formatTimeZoneCity(doctor.timeZone)} time)
        </DetailRow>
        <DetailRow icon={UserRound} label="Doctor">
          {doctor.displayName} · {doctor.specialtyName}
        </DetailRow>
        <DetailRow icon={MapPin} label="Address">
          {doctor.practiceName}, {doctor.address}
        </DetailRow>
      </dl>

      <p className="flex items-center justify-center gap-2 text-sm text-muted-fg">
        <Info aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
        Free cancellation until {formatShortDate(deadlineDate)},{' '}
        {formatTime(deadline, doctor.timeZone)}.
      </p>

      <div className="flex flex-col-reverse gap-3 *:flex-1 sm:flex-row">
        {/* A plain link: the route answers with a file download, not a page. */}
        <a
          href={getAppointmentCalendarPath(appointment.id)}
          download
          className={buttonVariants({ variant: 'secondary', size: 'lg' })}
        >
          <CalendarPlus aria-hidden strokeWidth={1.75} />
          Add to calendar
        </a>
        <Link href="/appointments" className={buttonVariants({ size: 'lg' })}>
          View my appointments
        </Link>
      </div>
    </div>
  );
}
