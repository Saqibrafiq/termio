import { Temporal } from 'temporal-polyfill';
import { formatMinute } from './build-schedule';
import type { ScheduleDay, ScheduleEntry } from './schedule-types';

/** "Good morning" until noon, "Good afternoon" until 18:00, then "Good evening". */
export function getGreeting(localHour: number): string {
  if (localHour < 12) return 'Good morning';
  if (localHour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** "Dr. Lena Hoffmann" → "Dr. Hoffmann". */
export function getDoctorSurname(displayName: string): string {
  const words = displayName.trim().split(/\s+/);
  const surname = words.at(-1) ?? displayName;
  return words[0] === 'Dr.' && words.length > 1 ? `Dr. ${surname}` : surname;
}

/** "Sabine Krause (Demo)" → "S. Krause", for the narrow week grid. */
export function getShortPatientName(name: string): string {
  const words = name
    .replace(/\s*\(Demo\)$/, '')
    .trim()
    .split(/\s+/);
  const first = words[0];
  const last = words.at(-1);
  if (!first || !last || words.length === 1) return words.join(' ');
  return `${first.charAt(0)}. ${last}`;
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** "4 patients to go · lunch at 12:00 · last visit 16:00", for the Today hero. */
export function describeDay(day: ScheduleDay): string {
  if (day.openRanges.length === 0 && day.entries.length === 0) return 'Practice closed';
  if (day.isAway && day.entries.length === 0) return 'Time off';
  if (day.entries.length === 0) return 'No appointments booked';

  const parts: string[] = [];
  const toGo = day.entries.filter((entry) => entry.state !== 'done').length;
  parts.push(toGo === 0 ? 'All visits done' : `${countLabel(toGo, 'patient', 'patients')} to go`);
  const breakBlock = day.blocks.find((block) => block.kind === 'break');
  if (breakBlock) {
    const isLunch = breakBlock.startMinute >= 11 * 60 && breakBlock.startMinute < 15 * 60;
    parts.push(`${isLunch ? 'lunch' : 'break'} at ${formatMinute(breakBlock.startMinute)}`);
  }
  const last = day.entries.at(-1);
  if (last) parts.push(`last visit ${last.time}`);
  return parts.join(' · ');
}

/** "in 12 min", "in 2 h 5 min", or "now" once it has started. */
export function describeTimeUntil(entry: ScheduleEntry, now: Temporal.Instant): string {
  const minutes = Math.ceil(
    Temporal.Instant.from(entry.start).since(now).total({ unit: 'minutes' }),
  );
  if (minutes <= 0) return 'now';
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `in ${hours} h` : `in ${hours} h ${rest} min`;
}

/** Share of the slots that are booked, 0–100 (100 when the day has no slots but bookings). */
export function getBookedPercent(day: Pick<ScheduleDay, 'bookedCount' | 'capacity'>): number {
  if (day.capacity === 0) return day.bookedCount > 0 ? 100 : 0;
  return Math.min(100, Math.round((day.bookedCount / day.capacity) * 100));
}

/** "Week 2", ISO week numbering. */
export function getWeekLabel(weekStart: string): string {
  return `Week ${Temporal.PlainDate.from(weekStart).weekOfYear}`;
}
