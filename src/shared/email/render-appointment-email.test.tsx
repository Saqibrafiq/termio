import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { renderAppointmentEmail } from './render-appointment-email';

const details = {
  kind: 'cancellation' as const,
  cancelledBy: 'doctor' as const,
  cancelReason: 'Practice closed <today>',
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
  start: Temporal.Instant.from('2027-01-12T09:20:00Z'),
  end: Temporal.Instant.from('2027-01-12T09:40:00Z'),
  links: {
    appointments: 'http://localhost:3000/appointments',
    calendar: 'http://localhost:3000/appointments/a1/ics',
    doctorProfile: 'http://localhost:3000/doctors/lena-hoffmann',
  },
};

describe('renderAppointmentEmail', () => {
  it('renders a complete HTML email with the subject, details and links', async () => {
    const email = await renderAppointmentEmail(details);

    expect(email.subject).toBe('Cancelled by the practice: Dr. Lena Hoffmann, Tue 12 Jan at 10:20');
    expect(email.html).toMatch(/^<!DOCTYPE html/i);
    expect(email.html).toContain('<html lang="en"');
    expect(email.html).toContain('Dr. Lena Hoffmann cancelled your appointment');
    expect(email.html).toContain('href="http://localhost:3000/doctors/lena-hoffmann"');
    expect(email.html).toContain('role="presentation"');
  });

  it('escapes text from the database', async () => {
    const email = await renderAppointmentEmail(details);

    expect(email.html).toContain('Practice closed &lt;today&gt;');
    expect(email.html).not.toContain('<today>');
  });

  it('has a plain-text part for clients that do not show HTML', async () => {
    const email = await renderAppointmentEmail(details);

    expect(email.text).toContain('Hi Jonas,');
    expect(email.text).toContain('10:20–10:40 (Berlin time)');
    expect(email.text).not.toContain('<table');
  });
});
