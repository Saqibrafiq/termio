import type { ScheduleEntry } from '../lib/schedule-types';

const STATE_SUFFIX: Record<ScheduleEntry['state'], string> = {
  done: ', done',
  next: ', next',
  upcoming: '',
  cancelled: ', cancelled',
};

/** Spoken after an appointment's visible text: ", done" or ", cancelled" ("Next" shows). */
export const HIDDEN_STATE_TEXT: Record<ScheduleEntry['state'], string> = {
  ...STATE_SUFFIX,
  next: '',
};

/** Spoken after an appointment that shows no state at all (the week grid). */
export const STATE_TEXT = STATE_SUFFIX;

/** "10:20, Jonas Weber, Follow-up, next", for a control that names the appointment. */
export function describeEntry(entry: ScheduleEntry): string {
  const reason = entry.reason ? `, ${entry.reason}` : '';
  return `${entry.time}, ${entry.patientName}${reason}${STATE_SUFFIX[entry.state]}`;
}
