import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { bookAppointmentSchema } from './book-appointment-schema';

const valid = {
  doctorSlug: 'lena-hoffmann',
  slotStart: '2027-01-12T09:20:00Z',
  reason: '  Annual check-up  ',
  acceptsCancellationPolicy: 'on',
};

function fieldErrorsOf(input: Record<string, unknown>) {
  const result = bookAppointmentSchema.safeParse(input);
  if (result.success) throw new Error('Expected the input to be rejected');
  return z.flattenError(result.error).fieldErrors;
}

describe('bookAppointmentSchema', () => {
  it('accepts a complete booking and trims the reason', () => {
    expect(bookAppointmentSchema.parse(valid)).toEqual({ ...valid, reason: 'Annual check-up' });
  });

  it('stores a missing or blank reason as null', () => {
    expect(bookAppointmentSchema.parse({ ...valid, reason: undefined }).reason).toBeNull();
    expect(bookAppointmentSchema.parse({ ...valid, reason: '   ' }).reason).toBeNull();
  });

  it('rejects a reason longer than 140 characters', () => {
    expect(fieldErrorsOf({ ...valid, reason: 'a'.repeat(141) }).reason).toEqual([
      'Please shorten this to 140 characters.',
    ]);
  });

  it('asks to confirm the cancellation policy when the box is not ticked', () => {
    const { acceptsCancellationPolicy: _omitted, ...unchecked } = valid;
    expect(fieldErrorsOf(unchecked).acceptsCancellationPolicy).toEqual([
      'Please confirm to continue.',
    ]);
  });

  it('rejects a start that is not a UTC instant', () => {
    for (const slotStart of [
      'tomorrow',
      '2027-01-12',
      '2027-01-12T10:20:00+01:00',
      '2027-13-40T09:20:00Z',
    ]) {
      expect(fieldErrorsOf({ ...valid, slotStart }).slotStart).toEqual(['Please choose a time.']);
    }
  });
});
