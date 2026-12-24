import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  canPatientChangeAppointment,
  getEarliestBookableStart,
  getLatestBookableStart,
  getRateLimitRetryMinutes,
  getRateLimitWindowStart,
  hasReachedUpcomingAppointmentLimit,
  isBookableStart,
  isReminderDue,
} from './policies';

const now = Temporal.Instant.from('2027-01-12T09:00:00Z');

describe('booking window', () => {
  it('starts two hours from now', () => {
    expect(getEarliestBookableStart(now).toString()).toBe('2027-01-12T11:00:00Z');
  });

  it('ends sixty days from now', () => {
    expect(getLatestBookableStart(now).toString()).toBe('2027-03-13T09:00:00Z');
  });

  it('accepts a slot exactly two hours away and rejects one a minute earlier', () => {
    expect(isBookableStart(Temporal.Instant.from('2027-01-12T11:00:00Z'), now)).toBe(true);
    expect(isBookableStart(Temporal.Instant.from('2027-01-12T10:59:00Z'), now)).toBe(false);
  });

  it('rejects a slot beyond sixty days', () => {
    expect(isBookableStart(Temporal.Instant.from('2027-03-13T09:01:00Z'), now)).toBe(false);
  });
});

describe('canPatientChangeAppointment', () => {
  it('allows changes while the start is at least 24 hours away', () => {
    expect(canPatientChangeAppointment(Temporal.Instant.from('2027-01-13T09:00:00Z'), now)).toBe(
      true,
    );
  });

  it('blocks changes inside the 24-hour window', () => {
    expect(canPatientChangeAppointment(Temporal.Instant.from('2027-01-13T08:59:00Z'), now)).toBe(
      false,
    );
  });
});

describe('hasReachedUpcomingAppointmentLimit', () => {
  it('allows a third booking but not a fourth', () => {
    expect(hasReachedUpcomingAppointmentLimit(2)).toBe(false);
    expect(hasReachedUpcomingAppointmentLimit(3)).toBe(true);
  });
});

describe('isReminderDue', () => {
  const start = Temporal.Instant.from('2027-01-13T09:00:00Z');
  const bookedAt = Temporal.Instant.from('2027-01-05T10:00:00Z');

  it('is due from 24 hours before the start until it starts', () => {
    expect(isReminderDue({ start, bookedAt, now: start.subtract({ hours: 24 }) })).toBe(true);
    expect(isReminderDue({ start, bookedAt, now: start.subtract({ minutes: 1 }) })).toBe(true);
  });

  it('is not due earlier, or once the appointment has started', () => {
    expect(isReminderDue({ start, bookedAt, now: start.subtract({ hours: 25 }) })).toBe(false);
    expect(isReminderDue({ start, bookedAt, now: start })).toBe(false);
  });

  it('skips appointments booked less than 24 hours ahead', () => {
    const lateBooking = start.subtract({ hours: 20 });
    expect(isReminderDue({ start, bookedAt: lateBooking, now: start.subtract({ hours: 2 }) })).toBe(
      false,
    );
  });
});

describe('rate limit windows', () => {
  const tenMinutes = { maxAttempts: 10, windowMinutes: 10 };

  it('starts the window on the last whole ten minutes', () => {
    expect(
      getRateLimitWindowStart(Temporal.Instant.from('2027-01-12T09:07:30Z'), tenMinutes).toString(),
    ).toBe('2027-01-12T09:00:00Z');
    expect(
      getRateLimitWindowStart(Temporal.Instant.from('2027-01-12T09:10:00Z'), tenMinutes).toString(),
    ).toBe('2027-01-12T09:10:00Z');
  });

  it('counts the minutes until the window ends, rounding up', () => {
    expect(
      getRateLimitRetryMinutes(Temporal.Instant.from('2027-01-12T09:07:30Z'), tenMinutes),
    ).toBe(3);
    expect(
      getRateLimitRetryMinutes(Temporal.Instant.from('2027-01-12T09:09:59Z'), tenMinutes),
    ).toBe(1);
    expect(
      getRateLimitRetryMinutes(Temporal.Instant.from('2027-01-12T09:00:00Z'), tenMinutes),
    ).toBe(10);
  });
});
