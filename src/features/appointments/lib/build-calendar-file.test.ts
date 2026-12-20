import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  buildCalendarFile,
  escapeCalendarText,
  foldCalendarLine,
  formatCalendarInstant,
  type CalendarEvent,
} from './build-calendar-file';

const event: CalendarEvent = {
  id: '3f2a9c1e-0000-4000-8000-000000000001',
  start: Temporal.Instant.from('2027-01-12T09:20:00Z'),
  end: Temporal.Instant.from('2027-01-12T09:40:00Z'),
  title: 'Appointment with Dr. Lena Hoffmann',
  location: 'Praxis Hoffmann, Hauptstraße 41, 91054 Erlangen',
  description: 'General practice. Free cancellation until Mon 11 Jan, 10:20.',
  isCancelled: false,
  sequence: 0,
};
const now = Temporal.Instant.from('2027-01-02T08:15:30.456Z');

function build(overrides: Partial<CalendarEvent> = {}) {
  return buildCalendarFile({ event: { ...event, ...overrides }, now, uidDomain: 'termio.test' });
}

/** Undoes line folding, as a calendar app does. */
function unfold(file: string): string[] {
  return file.replaceAll('\r\n ', '').split('\r\n');
}

describe('buildCalendarFile', () => {
  it('builds one event in UTC with a stable UID and a reminder an hour before', () => {
    const lines = unfold(build());
    expect(lines).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Termio//Appointments//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:3f2a9c1e-0000-4000-8000-000000000001@termio.test',
      'DTSTAMP:20270102T081530Z',
      'DTSTART:20270112T092000Z',
      'DTEND:20270112T094000Z',
      'SEQUENCE:0',
      'STATUS:CONFIRMED',
      'SUMMARY:Appointment with Dr. Lena Hoffmann',
      'LOCATION:Praxis Hoffmann\\, Hauptstraße 41\\, 91054 Erlangen',
      'DESCRIPTION:General practice. Free cancellation until Mon 11 Jan\\, 10:20.',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT1H',
      'DESCRIPTION:Appointment with Dr. Lena Hoffmann',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ]);
  });

  it('uses CRLF line endings and keeps every line within 75 octets', () => {
    const file = build({ description: 'Ä long note. '.repeat(20) });
    expect(file.endsWith('\r\n')).toBe(true);
    expect(file.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/);
    for (const line of file.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('marks a cancelled appointment and carries its sequence', () => {
    const lines = unfold(build({ isCancelled: true, sequence: 2 }));
    expect(lines).toContain('STATUS:CANCELLED');
    expect(lines).toContain('SEQUENCE:2');
  });
});

describe('formatCalendarInstant', () => {
  it('writes UTC date-time without separators or fractions', () => {
    expect(formatCalendarInstant(Temporal.Instant.from('2027-10-31T01:30:59.999Z'))).toBe(
      '20271031T013100Z',
    );
  });
});

describe('escapeCalendarText', () => {
  it('escapes backslashes, semicolons, commas and newlines', () => {
    expect(escapeCalendarText('a\\b; c, d\ne\r\nf')).toBe('a\\\\b\\; c\\, d\\ne\\nf');
  });
});

describe('foldCalendarLine', () => {
  it('leaves short lines alone', () => {
    expect(foldCalendarLine('SUMMARY:Short')).toBe('SUMMARY:Short');
  });

  it('never splits a multi-byte character', () => {
    const line = `DESCRIPTION:${'a'.repeat(62)}ßßß${'b'.repeat(80)}`;
    const folded = foldCalendarLine(line);
    expect(folded.replaceAll('\r\n ', '')).toBe(line);
    for (const part of folded.split('\r\n')) {
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
      expect(part).not.toContain('\uFFFD');
    }
  });
});
