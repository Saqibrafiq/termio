import { describe, expect, it } from 'vitest';
import { getInitials } from './avatar';

describe('getInitials', () => {
  it.each([
    ['Dr. Lena Hoffmann', 'LH'],
    ['Jonas Weber (Demo)', 'JW'],
    ['Prof. Dr. Mehmet Yıldız', 'MY'],
    ['Marie', 'M'],
    ['  elif   demir ', 'ED'],
    ['Dr. Clara Weiß', 'CW'],
  ])('turns %s into %s', (name, initials) => {
    expect(getInitials(name)).toBe(initials);
  });

  it('returns an empty string for an empty name', () => {
    expect(getInitials('')).toBe('');
  });
});
