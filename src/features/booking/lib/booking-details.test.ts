import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  describeFormProblems,
  getDoctorShortName,
  getFreeCancellationDeadline,
  getShortAddress,
} from './booking-details';

describe('getShortAddress', () => {
  it('keeps the street and the city', () => {
    expect(getShortAddress('Hauptstraße 41, 91054 Erlangen', 'Erlangen')).toBe(
      'Hauptstraße 41, Erlangen',
    );
  });

  it('keeps an address without a comma', () => {
    expect(getShortAddress('Hauptstraße 41', 'Erlangen')).toBe('Hauptstraße 41');
  });
});

describe('getDoctorShortName', () => {
  it('keeps the title and the last name', () => {
    expect(getDoctorShortName('Dr. Lena Hoffmann')).toBe('Dr. Hoffmann');
    expect(getDoctorShortName('Prof. Dr. Anna Maria Schulz')).toBe('Prof. Schulz');
  });

  it('keeps names without a title', () => {
    expect(getDoctorShortName('Lena Hoffmann')).toBe('Lena Hoffmann');
    expect(getDoctorShortName('Dr. Hoffmann')).toBe('Dr. Hoffmann');
  });
});

describe('getFreeCancellationDeadline', () => {
  it('is 24 hours before the start', () => {
    expect(getFreeCancellationDeadline(Temporal.Instant.from('2027-01-12T09:20:00Z'))).toEqual(
      Temporal.Instant.from('2027-01-11T09:20:00Z'),
    );
  });
});

describe('describeFormProblems', () => {
  it('names both problems in one sentence, in form order', () => {
    expect(
      describeFormProblems({
        acceptsCancellationPolicy: ['Please confirm to continue.'],
        reason: ['Please shorten this to 140 characters.'],
      }),
    ).toEqual({
      title: 'There are 2 problems',
      description:
        'Shorten the reason for visit to 140 characters, and confirm the cancellation policy.',
    });
  });

  it('uses the singular for one problem', () => {
    expect(describeFormProblems({ acceptsCancellationPolicy: ['x'] })).toEqual({
      title: 'There is 1 problem',
      description: 'Confirm the cancellation policy.',
    });
  });

  it('lists three problems with commas', () => {
    expect(
      describeFormProblems({ slotStart: ['x'], reason: ['x'], acceptsCancellationPolicy: ['x'] })
        .description,
    ).toBe(
      'Choose another time, shorten the reason for visit to 140 characters, and confirm the cancellation policy.',
    );
  });
});
