import { describe, expect, it } from 'vitest';
import { getShortAddress } from './short-address';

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
