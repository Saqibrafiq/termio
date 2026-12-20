import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  getAppointmentEmailContent,
  type AppointmentEmailDetails,
} from './appointment-email-content';

const details: AppointmentEmailDetails = {
  kind: 'confirmation',
  patientName: 'Jonas Weber (Demo)',
  doctor: {
    displayName: 'Dr. Lena Hoffmann',
    specialtyName: 'General practice',
    practiceName: 'Praxis Hoffmann',
    address: 'Hauptstraße 12',
    city: 'Erlangen',
    practicePhone: '+49 9131 000000',
    timeZone: 'Europe/Berlin',
  },
  // 10:20–10:40 in Berlin (UTC+1 in January).
  start: Temporal.Instant.from('2027-01-12T09:20:00Z'),
  end: Temporal.Instant.from('2027-01-12T09:40:00Z'),
  links: {
    appointments: 'http://localhost:3000/appointments',
    calendar: 'http://localhost:3000/appointments/a1/ics',
    doctorProfile: 'http://localhost:3000/doctors/lena-hoffmann',
  },
};

describe('getAppointmentEmailContent', () => {
  it('confirms a booking in the doctor’s time zone, with a calendar link', () => {
    const content = getAppointmentEmailContent(details);

    expect(content.subject).toBe('Booked: Dr. Lena Hoffmann, Tue 12 Jan at 10:20');
    expect(content.greeting).toBe('Hi Jonas,');
    expect(content.intro).toBe(
      "You're seeing Dr. Lena Hoffmann (General practice) on Tuesday, 12 January 2027 at 10:20.",
    );
    expect(content.when).toEqual({
      date: 'Tuesday, 12 January 2027',
      time: '10:20–10:40 (Berlin time)',
    });
    expect(content.primaryAction).toEqual({
      label: 'Add to calendar',
      href: details.links.calendar,
    });
    expect(content.note).toContain('until 24 hours before');
    expect(content.note).toContain('Praxis Hoffmann on +49 9131 000000');
    expect(content.isCancelled).toBe(false);
  });

  it('shows the old time when an appointment moved', () => {
    const content = getAppointmentEmailContent({
      ...details,
      kind: 'reschedule',
      previousStart: Temporal.Instant.from('2027-01-11T07:00:00Z'),
    });

    expect(content.subject).toBe('Moved: Dr. Lena Hoffmann, now Tue 12 Jan at 10:20');
    expect(content.previousTime).toBe('Was: Monday, 11 January 2027 at 08:00');
  });

  it('tells a patient who cancelled that the time is free again', () => {
    const content = getAppointmentEmailContent({
      ...details,
      kind: 'cancellation',
      cancelledBy: 'patient',
    });

    expect(content.heading).toBe('Your appointment is cancelled');
    expect(content.intro).toContain('The time is free for other patients now.');
    expect(content.primaryAction.href).toBe(details.links.doctorProfile);
    expect(content.isCancelled).toBe(true);
  });

  it('quotes the practice’s reason when the doctor cancelled', () => {
    const content = getAppointmentEmailContent({
      ...details,
      kind: 'cancellation',
      cancelledBy: 'doctor',
      cancelReason: '  Practice closed for a training day.  ',
    });

    expect(content.subject).toBe(
      'Cancelled by the practice: Dr. Lena Hoffmann, Tue 12 Jan at 10:20',
    );
    expect(content.heading).toBe('Dr. Lena Hoffmann cancelled your appointment');
    expect(content.quotedReason).toBe('Practice closed for a training day.');
  });

  it('leaves out an empty reason', () => {
    const content = getAppointmentEmailContent({
      ...details,
      kind: 'cancellation',
      cancelledBy: 'doctor',
      cancelReason: ' ',
    });

    expect(content.quotedReason).toBeUndefined();
  });

  it('reminds the patient and points them to the phone, as online changes are closed', () => {
    const content = getAppointmentEmailContent({ ...details, kind: 'reminder' });

    expect(content.subject).toBe('Reminder: Dr. Lena Hoffmann, Tue 12 Jan at 10:20');
    expect(content.note).toBe(
      "Can't make it? It's less than 24 hours away, so please call Praxis Hoffmann on +49 9131 000000.",
    );
  });

  it('keeps the wall-clock time across a daylight saving change', () => {
    // 28 March 2027: Berlin moves to UTC+2. 09:00 local is 07:00 UTC.
    const content = getAppointmentEmailContent({
      ...details,
      start: Temporal.Instant.from('2027-03-29T07:00:00Z'),
      end: Temporal.Instant.from('2027-03-29T07:20:00Z'),
    });

    expect(content.when.time).toBe('09:00–09:20 (Berlin time)');
  });
});
