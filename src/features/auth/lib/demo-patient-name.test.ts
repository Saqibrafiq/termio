import { describe, expect, it } from 'vitest';
import { createDemoPatientName } from './demo-patient-name';

describe('createDemoPatientName', () => {
  it('combines a first and a last name and marks it as a demo', () => {
    expect(createDemoPatientName(() => 0)).toBe('Jonas Weber (Demo)');
  });

  it('uses the picked names', () => {
    expect(createDemoPatientName((length) => length - 1)).toBe('Amira Popescu (Demo)');
  });

  it('always produces a name with the demo suffix', () => {
    for (let index = 0; index < 50; index++) {
      expect(createDemoPatientName()).toMatch(/^\S+ \S+ \(Demo\)$/);
    }
  });
});
