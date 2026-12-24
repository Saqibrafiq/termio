import { describe, expect, it } from 'vitest';
import { getNavigationItems, isActiveItem, isActivePath } from './navigation';

describe('getNavigationItems', () => {
  it('shows search and appointments to patients and visitors', () => {
    expect(getNavigationItems('patient').map((item) => item.href)).toEqual([
      '/doctors',
      '/appointments',
    ]);
    expect(getNavigationItems(null).map((item) => item.href)).toEqual([
      '/doctors',
      '/appointments',
    ]);
  });

  it('shows today, the week and availability to doctors', () => {
    expect(getNavigationItems('doctor').map((item) => item.href)).toEqual([
      '/doctor',
      '/doctor/week',
      '/doctor/availability',
    ]);
  });
});

describe('isActivePath', () => {
  it('matches the page and pages below it', () => {
    expect(isActivePath('/doctors', '/doctors')).toBe(true);
    expect(isActivePath('/doctors/lena-hoffmann', '/doctors')).toBe(true);
  });

  it('does not confuse /doctor with /doctors', () => {
    expect(isActivePath('/doctors', '/doctor')).toBe(false);
    expect(isActivePath('/doctor/availability', '/doctor')).toBe(true);
  });
});

describe('isActiveItem', () => {
  it('keeps Today inactive on the other doctor pages', () => {
    const [today, week] = getNavigationItems('doctor');
    expect(isActiveItem('/doctor', today!)).toBe(true);
    expect(isActiveItem('/doctor/week', today!)).toBe(false);
    expect(isActiveItem('/doctor/week', week!)).toBe(true);
  });
});
