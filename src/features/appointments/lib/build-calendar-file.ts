import type { Temporal } from 'temporal-polyfill';

/** One appointment as a calendar event. */
export type CalendarEvent = {
  /** Stable id: the same appointment always gets the same `UID`, so re-imports update it. */
  id: string;
  start: Temporal.Instant;
  end: Temporal.Instant;
  title: string;
  location: string;
  description: string;
  isCancelled: boolean;
  /** Bumped on every change (the appointment's `version - 1`). */
  sequence: number;
};

const LINE_BREAK = '\r\n';
/** RFC 5545 §3.1: lines are at most 75 octets, continued on the next line after one space. */
const MAX_LINE_OCTETS = 75;
const encoder = new TextEncoder();

/** `2027-01-12T09:20:00Z` → `20270112T092000Z` (UTC, RFC 5545 §3.3.5 form 2). */
export function formatCalendarInstant(instant: Temporal.Instant): string {
  return instant
    .round({ smallestUnit: 'second' })
    .toString()
    .replaceAll('-', '')
    .replaceAll(':', '');
}

/** Escapes a TEXT value (RFC 5545 §3.3.11). */
export function escapeCalendarText(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll(/\r?\n/g, '\\n');
}

/** Folds a content line at 75 octets without splitting a multi-byte character. */
export function foldCalendarLine(line: string): string {
  const parts: string[] = [];
  let current = '';
  let currentOctets = 0;
  for (const character of line) {
    const octets = encoder.encode(character).length;
    // Continuation lines start with a space, which counts towards their 75 octets.
    const limit = parts.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;
    if (currentOctets + octets > limit) {
      parts.push(current);
      current = '';
      currentOctets = 0;
    }
    current += character;
    currentOctets += octets;
  }
  parts.push(current);
  return parts.join(`${LINE_BREAK} `);
}

/**
 * An iCalendar file (RFC 5545) with one event in UTC and a reminder one hour before.
 * `now` becomes `DTSTAMP`; `uidDomain` makes the `UID` globally unique.
 */
export function buildCalendarFile({
  event,
  now,
  uidDomain,
}: {
  event: CalendarEvent;
  now: Temporal.Instant;
  uidDomain: string;
}): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Termio//Appointments//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@${uidDomain}`,
    `DTSTAMP:${formatCalendarInstant(now)}`,
    `DTSTART:${formatCalendarInstant(event.start)}`,
    `DTEND:${formatCalendarInstant(event.end)}`,
    `SEQUENCE:${event.sequence}`,
    `STATUS:${event.isCancelled ? 'CANCELLED' : 'CONFIRMED'}`,
    `SUMMARY:${escapeCalendarText(event.title)}`,
    `LOCATION:${escapeCalendarText(event.location)}`,
    `DESCRIPTION:${escapeCalendarText(event.description)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT1H',
    `DESCRIPTION:${escapeCalendarText(event.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(foldCalendarLine).join(LINE_BREAK) + LINE_BREAK;
}
