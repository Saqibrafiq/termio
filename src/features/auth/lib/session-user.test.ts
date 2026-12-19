import { describe, expect, it } from 'vitest';
import { getHomePath, toSessionUser } from './session-user';

describe('toSessionUser', () => {
  it('keeps the fields the app needs', () => {
    expect(
      toSessionUser({
        id: 'u1',
        name: 'Jonas Weber (Demo)',
        role: 'patient',
        isDemo: true,
        email: 'patient@demo.termio.invalid',
      }),
    ).toEqual({ id: 'u1', name: 'Jonas Weber (Demo)', role: 'patient', isDemo: true });
  });

  it('treats an unknown role as signed out', () => {
    expect(toSessionUser({ id: 'u1', name: 'X', role: 'admin', isDemo: false })).toBeNull();
  });

  it('treats a missing user as signed out', () => {
    expect(toSessionUser(undefined)).toBeNull();
  });
});

describe('getHomePath', () => {
  it('sends patients to the doctor search and doctors to their schedule', () => {
    expect(getHomePath('patient')).toBe('/doctors');
    expect(getHomePath('doctor')).toBe('/doctor');
  });
});
