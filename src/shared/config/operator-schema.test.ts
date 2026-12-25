import { describe, expect, it } from 'vitest';
import { parseOperator } from './operator-schema';

const contact = { OPERATOR_NAME: 'Jonas Weber', OPERATOR_EMAIL: 'jonas@example.com' };

describe('parseOperator', () => {
  it('is null while nothing is set, also when the variables are empty', () => {
    expect(parseOperator({})).toBeNull();
    expect(
      parseOperator({ OPERATOR_NAME: '', OPERATOR_EMAIL: '', OPERATOR_ADDRESS: '' }),
    ).toBeNull();
  });

  it('splits the address into lines', () => {
    expect(
      parseOperator({ ...contact, OPERATOR_ADDRESS: 'Example Street 1 | 91052 Erlangen|Germany ' }),
    ).toEqual({
      name: 'Jonas Weber',
      email: 'jonas@example.com',
      addressLines: ['Example Street 1', '91052 Erlangen', 'Germany'],
    });
  });

  it('works without an address, so there is a privacy contact but no Impressum', () => {
    expect(parseOperator(contact)?.addressLines).toBeNull();
  });

  it('rejects incomplete settings', () => {
    expect(() => parseOperator({ OPERATOR_NAME: 'Jonas Weber' })).toThrow(/OPERATOR_EMAIL/);
    expect(() => parseOperator({ OPERATOR_ADDRESS: 'Example Street 1' })).toThrow(/OPERATOR_NAME/);
    expect(() => parseOperator({ ...contact, OPERATOR_EMAIL: 'not an email' })).toThrow(
      /OPERATOR_EMAIL/,
    );
  });
});
