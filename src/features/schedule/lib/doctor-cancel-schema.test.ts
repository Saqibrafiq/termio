import { describe, expect, it } from 'vitest';
import { doctorCancelSchema, getPatientCancelReason } from './doctor-cancel-schema';

const appointmentId = '00000000-0000-4000-8000-0000000000a1';

describe('doctorCancelSchema', () => {
  it('accepts a reason with or without a message, trimming it', () => {
    expect(doctorCancelSchema.parse({ appointmentId, reason: 'unavailable' })).toEqual({
      appointmentId,
      reason: 'unavailable',
      message: '',
    });
    expect(
      doctorCancelSchema.parse({ appointmentId, reason: 'other', message: '  Sorry.  ' }).message,
    ).toBe('Sorry.');
  });

  it('rejects an unknown reason and a message over 140 characters', () => {
    expect(doctorCancelSchema.safeParse({ appointmentId, reason: 'bored' }).success).toBe(false);
    expect(
      doctorCancelSchema.safeParse({ appointmentId, reason: 'other', message: 'a'.repeat(141) })
        .success,
    ).toBe(false);
  });
});

describe('getPatientCancelReason', () => {
  it('prefers the doctor’s message', () => {
    expect(getPatientCancelReason({ reason: 'unavailable', message: 'Please rebook.' })).toBe(
      'Please rebook.',
    );
  });

  it('falls back to the reason as a sentence, or nothing for another reason', () => {
    expect(getPatientCancelReason({ reason: 'emergency', message: ' ' })).toBe(
      'The doctor had to attend to an emergency.',
    );
    expect(getPatientCancelReason({ reason: 'other', message: '' })).toBeNull();
  });
});
