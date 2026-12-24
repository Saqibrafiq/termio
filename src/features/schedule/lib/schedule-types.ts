/** One appointment in the doctor's calendar. Instants are ISO strings, so it can reach the client. */
export type ScheduleAppointment = {
  id: string;
  start: string;
  end: string;
  status: 'booked' | 'completed' | 'cancelled';
  reason: string | null;
  patientName: string;
  /** When the patient booked it (all bookings are made online). */
  bookedAt: string;
  /** Earlier, not cancelled appointments of this patient with this doctor. */
  earlierVisits: number;
  /** Start of the latest of those, or null. */
  lastVisitAt: string | null;
};

/** Where an appointment stands, from the doctor's point of view. */
export type ScheduleEntryState = 'done' | 'next' | 'upcoming' | 'cancelled';

/** An appointment placed on a day: minutes since local midnight, time label and state. */
export type ScheduleEntry = ScheduleAppointment & {
  startMinute: number;
  endMinute: number;
  /** "10:20", in the doctor's time zone. */
  time: string;
  state: ScheduleEntryState;
};

/** A stretch of the day when patients can't book: between opening hours, outside them, or away. */
export type ScheduleBlock = {
  kind: 'break' | 'closed' | 'time-off';
  startMinute: number;
  endMinute: number;
};

export type MinuteRange = { startMinute: number; endMinute: number };

export type ScheduleDay = {
  /** ISO date in the doctor's time zone. */
  date: string;
  /** Opening hours that day; empty when closed. */
  openRanges: MinuteRange[];
  /** True when time off covers all of the opening hours. */
  isAway: boolean;
  blocks: ScheduleBlock[];
  /** Appointments that still take place (cancelled ones left out), soonest first. */
  entries: ScheduleEntry[];
  /** Booked plus done appointments, and how many the opening hours fit (for "92%"). */
  bookedCount: number;
  capacity: number;
  cancelledCount: number;
  /** Free times still bookable that day ("11:20"). */
  freeTimes: string[];
};
