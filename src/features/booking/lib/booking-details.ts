import { Temporal } from 'temporal-polyfill';
import { CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';

/** What the booking form shows about the doctor. */
export type BookingDoctor = {
  slug: string;
  displayName: string;
  specialtyName: string;
  practiceName: string;
  /** Full address, e.g. "Hauptstraße 41, 91054 Erlangen". */
  address: string;
  city: string;
  timeZone: string;
  slotMinutes: number;
};

/** "Hauptstraße 41, 91054 Erlangen" + "Erlangen" → "Hauptstraße 41, Erlangen". */
export function getShortAddress(address: string, city: string): string {
  const street = address.split(',')[0]?.trim() ?? address;
  return street === address ? address : `${street}, ${city}`;
}

/** "Dr. Lena Hoffmann" → "Dr. Hoffmann"; names without a title stay as they are. */
export function getDoctorShortName(displayName: string): string {
  const words = displayName.trim().split(/\s+/);
  const [title] = words;
  const lastName = words.at(-1);
  if (words.length < 3 || !title?.endsWith('.') || !lastName) return displayName;
  return `${title} ${lastName}`;
}

/** Patients can cancel free of charge until this instant. */
export function getFreeCancellationDeadline(start: Temporal.Instant): Temporal.Instant {
  return start.subtract({ hours: CANCELLATION_WINDOW_HOURS });
}

/** How each form field's problem reads in the error summary, in form order. */
const PROBLEM_SUMMARIES: Record<string, string> = {
  slotStart: 'choose another time',
  reason: 'shorten the reason for visit to 140 characters',
  acceptsCancellationPolicy: 'confirm the cancellation policy',
};

/**
 * The error summary for a failed submit: "There are 2 problems" and one sentence naming what
 * to fix, e.g. "Shorten the reason for visit to 140 characters, and confirm the cancellation
 * policy."
 */
export function describeFormProblems(fieldErrors: Record<string, string[] | undefined>): {
  title: string;
  description: string;
} {
  const fields = Object.keys(PROBLEM_SUMMARIES).filter(
    (field) => (fieldErrors[field]?.length ?? 0) > 0,
  );
  const parts = fields.map((field) => PROBLEM_SUMMARIES[field] ?? field);
  const title = parts.length === 1 ? 'There is 1 problem' : `There are ${parts.length} problems`;
  const sentence =
    parts.length <= 1
      ? (parts[0] ?? 'check the form')
      : `${parts.slice(0, -1).join(', ')}, and ${parts.at(-1)}`;
  return { title, description: `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.` };
}
