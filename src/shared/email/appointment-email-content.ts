import type { Temporal } from 'temporal-polyfill';
import { CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';
import {
  formatFullDate,
  formatShortDate,
  formatTime,
  formatTimeZoneCity,
} from '@/shared/lib/format-date-time';

/** Matches the `email_kind` database enum. */
export type AppointmentEmailKind = 'confirmation' | 'reschedule' | 'cancellation' | 'reminder';

/** Everything an appointment email says. Built from the database by `sendAppointmentEmail`. */
export type AppointmentEmailDetails = {
  kind: AppointmentEmailKind;
  patientName: string;
  doctor: {
    displayName: string;
    specialtyName: string;
    practiceName: string;
    address: string;
    city: string;
    practicePhone: string;
    timeZone: string;
  };
  start: Temporal.Instant;
  end: Temporal.Instant;
  /** Reschedule only: where the appointment was before. */
  previousStart?: Temporal.Instant;
  /** Cancellation only. */
  cancelledBy?: 'patient' | 'doctor';
  cancelReason?: string | null;
  /** Absolute urls. */
  links: { appointments: string; calendar: string; doctorProfile: string };
};

export type EmailAction = { label: string; href: string };

/** The words of one email, separate from its layout so they can be tested as text. */
export type AppointmentEmailContent = {
  subject: string;
  /** Inbox preview line. */
  preview: string;
  heading: string;
  greeting: string;
  intro: string;
  /** "Was: …" line of a moved appointment. */
  previousTime?: string;
  /** The practice's reason, quoted, when the doctor cancelled. */
  quotedReason?: string;
  note?: string;
  primaryAction: EmailAction;
  secondaryAction?: EmailAction;
  /** Whether the When / Doctor / Where block is shown (struck through when cancelled). */
  isCancelled: boolean;
  when: { date: string; time: string };
};

function getLocalDate(instant: Temporal.Instant, timeZone: string): string {
  return instant.toZonedDateTimeISO(timeZone).toPlainDate().toString();
}

/** "Hi Jonas," from "Jonas Weber (Demo)". */
function getGreeting(patientName: string): string {
  const firstName = patientName.trim().split(/\s+/)[0];
  return firstName ? `Hi ${firstName},` : 'Hello,';
}

export function getAppointmentEmailContent(
  details: AppointmentEmailDetails,
): AppointmentEmailContent {
  const { doctor, links } = details;
  const timeZone = doctor.timeZone;
  const zoneLabel = `${formatTimeZoneCity(timeZone)} time`;
  const date = getLocalDate(details.start, timeZone);
  const startTime = formatTime(details.start, timeZone);
  const fullDate = formatFullDate(date);
  const shortWhen = `${formatShortDate(date)} at ${startTime}`;
  const longWhen = `${fullDate} at ${startTime}`;
  const when = {
    date: fullDate,
    time: `${startTime}–${formatTime(details.end, timeZone)} (${zoneLabel})`,
  };
  const greeting = getGreeting(details.patientName);
  const callPractice = `call ${doctor.practiceName} on ${doctor.practicePhone}`;
  const changePolicy = `Need to change it? You can reschedule or cancel online until ${CANCELLATION_WINDOW_HOURS} hours before. After that, please ${callPractice}.`;
  const viewAppointments = { label: 'View my appointments', href: links.appointments };
  const base = { greeting, when, isCancelled: false };

  switch (details.kind) {
    case 'confirmation': {
      const intro = `You're seeing ${doctor.displayName} (${doctor.specialtyName}) on ${longWhen}.`;
      return {
        ...base,
        subject: `Booked: ${doctor.displayName}, ${shortWhen}`,
        preview: intro,
        heading: 'Your appointment is booked',
        intro,
        note: changePolicy,
        primaryAction: { label: 'Add to calendar', href: links.calendar },
        secondaryAction: viewAppointments,
      };
    }
    case 'reschedule': {
      const intro = `Your appointment with ${doctor.displayName} is now on ${longWhen}.`;
      const previous = details.previousStart;
      return {
        ...base,
        subject: `Moved: ${doctor.displayName}, now ${shortWhen}`,
        preview: intro,
        heading: 'Your appointment has moved',
        intro,
        previousTime: previous
          ? `Was: ${formatFullDate(getLocalDate(previous, timeZone))} at ${formatTime(previous, timeZone)}`
          : undefined,
        note: changePolicy,
        primaryAction: { label: 'Add the new time to your calendar', href: links.calendar },
        secondaryAction: viewAppointments,
      };
    }
    case 'cancellation': {
      const findAnotherTime = { label: 'Book another time', href: links.doctorProfile };
      if (details.cancelledBy === 'doctor') {
        const intro = `${doctor.displayName} had to cancel your appointment on ${longWhen}.`;
        return {
          ...base,
          isCancelled: true,
          subject: `Cancelled by the practice: ${doctor.displayName}, ${shortWhen}`,
          preview: intro,
          heading: `${doctor.displayName} cancelled your appointment`,
          intro,
          quotedReason: details.cancelReason?.trim() || undefined,
          note: `We're sorry for the trouble. Book another time online, or ${callPractice}.`,
          primaryAction: findAnotherTime,
          secondaryAction: viewAppointments,
        };
      }
      const intro = `You cancelled your appointment with ${doctor.displayName} on ${longWhen}. The time is free for other patients now.`;
      return {
        ...base,
        isCancelled: true,
        subject: `Cancelled: ${doctor.displayName}, ${shortWhen}`,
        preview: intro,
        heading: 'Your appointment is cancelled',
        intro,
        primaryAction: findAnotherTime,
        secondaryAction: viewAppointments,
      };
    }
    case 'reminder': {
      const intro = `A reminder of your appointment with ${doctor.displayName} on ${longWhen}.`;
      return {
        ...base,
        subject: `Reminder: ${doctor.displayName}, ${shortWhen}`,
        preview: intro,
        heading: 'Your appointment is coming up',
        intro,
        note: `Can't make it? It's less than ${CANCELLATION_WINDOW_HOURS} hours away, so please ${callPractice}.`,
        primaryAction: viewAppointments,
        secondaryAction: { label: 'Add to calendar', href: links.calendar },
      };
    }
  }
}
