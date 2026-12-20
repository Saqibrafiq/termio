import { Temporal } from 'temporal-polyfill';
import { canPatientChangeAppointment } from '@/shared/config/policies';
import { formatShortDate, formatTime } from '@/shared/lib/format-date-time';

/** One of a patient's appointments with what the list shows about the doctor. */
export type PatientAppointment = {
  id: string;
  /** ISO instants. */
  start: string;
  end: string;
  status: 'booked' | 'cancelled' | 'completed';
  /** Bumped on every change; a reschedule sends it back to detect concurrent changes. */
  version: number;
  doctor: {
    id: string;
    slug: string;
    displayName: string;
    specialtyName: string;
    /** Full address, e.g. "Hauptstraße 41, 91054 Erlangen". */
    address: string;
    city: string;
    practicePhone: string;
    timeZone: string;
  };
};

export type AppointmentTab = 'upcoming' | 'past' | 'cancelled';

export const APPOINTMENT_TABS: readonly AppointmentTab[] = ['upcoming', 'past', 'cancelled'];

/** A card in the list: the appointment plus what is decided on the server with `now`. */
export type AppointmentListItem = PatientAppointment & {
  tab: AppointmentTab;
  /** Local date at the practice, `2027-01-12`. */
  date: string;
  /** Upcoming only: "Today", "Tomorrow", "In 3 days" within the next week, else null. */
  relativeDay: string | null;
  /** Upcoming only: false within the 24-hour window, when changes go through the practice. */
  canChange: boolean;
  /** Upcoming only: true within the next seven days ("This week" in the list). */
  isThisWeek: boolean;
};

export type AppointmentLists = Record<AppointmentTab, AppointmentListItem[]>;

function getLocalDate(instant: string, timeZone: string): Temporal.PlainDate {
  return Temporal.Instant.from(instant).toZonedDateTimeISO(timeZone).toPlainDate();
}

/** "Today", "Tomorrow", "In 3 days" for the next six days; null further out. */
export function getRelativeDayLabel(
  date: Temporal.PlainDate,
  today: Temporal.PlainDate,
): string | null {
  const days = today.until(date, { largestUnit: 'days' }).days;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1 && days < 7) return `In ${days} days`;
  return null;
}

function getTab(appointment: PatientAppointment, now: Temporal.Instant): AppointmentTab {
  if (appointment.status === 'cancelled') return 'cancelled';
  const hasEnded = Temporal.Instant.compare(Temporal.Instant.from(appointment.end), now) <= 0;
  return appointment.status === 'completed' || hasEnded ? 'past' : 'upcoming';
}

function byStart(first: PatientAppointment, second: PatientAppointment): number {
  return Temporal.Instant.compare(
    Temporal.Instant.from(first.start),
    Temporal.Instant.from(second.start),
  );
}

/**
 * Sorts a patient's appointments into the three tabs. Booked appointments that have ended
 * count as past (shown as completed) without a job marking them. Upcoming runs soonest first,
 * past and cancelled most recent first.
 */
export function groupPatientAppointments(
  appointments: readonly PatientAppointment[],
  now: Temporal.Instant,
): AppointmentLists {
  const lists: AppointmentLists = { upcoming: [], past: [], cancelled: [] };
  for (const appointment of appointments.toSorted(byStart)) {
    const { timeZone } = appointment.doctor;
    const tab = getTab(appointment, now);
    const date = getLocalDate(appointment.start, timeZone);
    const today = now.toZonedDateTimeISO(timeZone).toPlainDate();
    const isUpcoming = tab === 'upcoming';
    const relativeDay = isUpcoming ? getRelativeDayLabel(date, today) : null;
    lists[tab].push({
      ...appointment,
      tab,
      date: date.toString(),
      relativeDay,
      canChange:
        isUpcoming && canPatientChangeAppointment(Temporal.Instant.from(appointment.start), now),
      isThisWeek: relativeDay !== null,
    });
  }
  lists.past.reverse();
  lists.cancelled.reverse();
  return lists;
}

function pluralize(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/**
 * The line under the page title: "3 upcoming · your next visit is tomorrow at 10:20", or
 * "No upcoming visits · 4 past appointments".
 */
export function describeAppointmentLists(lists: AppointmentLists): string {
  const [next] = lists.upcoming;
  if (!next) {
    const pastCount = lists.past.length;
    return pastCount === 0
      ? 'No upcoming visits yet'
      : `No upcoming visits · ${pluralize(pastCount, 'past appointment')}`;
  }
  const time = formatTime(Temporal.Instant.from(next.start), next.doctor.timeZone);
  const day =
    next.relativeDay === 'Today' || next.relativeDay === 'Tomorrow'
      ? next.relativeDay.toLowerCase()
      : `on ${formatShortDate(next.date)}`;
  return `${lists.upcoming.length} upcoming · your next visit is ${day} at ${time}`;
}

/**
 * The card at a new time, for the optimistic move before the server answers: date, day label
 * and group follow the new start. `today` is the local date at the practice.
 */
export function moveAppointmentItem(
  item: AppointmentListItem,
  { start, end }: { start: string; end: string },
  today: string,
): AppointmentListItem {
  const date = getLocalDate(start, item.doctor.timeZone);
  const relativeDay = getRelativeDayLabel(date, Temporal.PlainDate.from(today));
  return {
    ...item,
    start,
    end,
    date: date.toString(),
    relativeDay,
    isThisWeek: relativeDay !== null,
  };
}

/** Soonest first, for the upcoming list after an optimistic move. */
export function sortByStart<T extends PatientAppointment>(items: readonly T[]): T[] {
  return items.toSorted(byStart);
}
