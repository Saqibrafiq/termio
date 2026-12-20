import { describe, expect, it } from 'vitest';
import { isDeadlock, mapDatabaseError } from './map-database-error';

function exclusionViolation(constraint: string) {
  return Object.assign(new Error('conflicting key value violates exclusion constraint'), {
    code: '23P01',
    constraint_name: constraint,
  });
}

describe('mapDatabaseError', () => {
  it('maps an overlap with another booking at the doctor to SLOT_TAKEN', () => {
    expect(mapDatabaseError(exclusionViolation('appointments_no_doctor_overlap'))).toBe(
      'SLOT_TAKEN',
    );
  });

  it('maps an overlap with the patient’s own booking to PATIENT_ALREADY_BOOKED', () => {
    expect(mapDatabaseError(exclusionViolation('appointments_no_patient_overlap'))).toBe(
      'PATIENT_ALREADY_BOOKED',
    );
  });

  it('finds the driver error inside a wrapping query error', () => {
    const wrapped = new Error('Failed query', {
      cause: exclusionViolation('appointments_no_doctor_overlap'),
    });
    expect(mapDatabaseError(wrapped)).toBe('SLOT_TAKEN');
  });

  it('returns UNKNOWN for other database errors', () => {
    const uniqueViolation = Object.assign(new Error('duplicate key'), { code: '23505' });
    expect(mapDatabaseError(uniqueViolation)).toBe('UNKNOWN');
  });

  it('returns UNKNOWN for an exclusion violation on an unknown constraint', () => {
    expect(mapDatabaseError(exclusionViolation('some_other_constraint'))).toBe('UNKNOWN');
  });

  it('returns UNKNOWN for values that are not errors', () => {
    expect(mapDatabaseError('boom')).toBe('UNKNOWN');
    expect(mapDatabaseError(undefined)).toBe('UNKNOWN');
  });
});

describe('isDeadlock', () => {
  it('recognises a deadlock, also when wrapped', () => {
    const deadlock = Object.assign(new Error('deadlock detected'), { code: '40P01' });
    expect(isDeadlock(deadlock)).toBe(true);
    expect(isDeadlock(new Error('Failed query', { cause: deadlock }))).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isDeadlock(exclusionViolation('appointments_no_doctor_overlap'))).toBe(false);
    expect(isDeadlock(new Error('boom'))).toBe(false);
  });
});
