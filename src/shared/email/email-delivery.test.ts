import { describe, expect, it } from 'vitest';
import { chooseEmailDelivery } from './email-delivery';

const resend = { resendApiKey: 're_test', emailFrom: 'Termio <hello@example.com>' };
const realAccount = { address: 'jonas@example.com', isDemo: false };

describe('chooseEmailDelivery', () => {
  it('sends for real to a real account when Resend is set up', () => {
    expect(chooseEmailDelivery(realAccount, resend)).toBe('sent');
  });

  it('always uses the outbox for demo accounts', () => {
    expect(chooseEmailDelivery({ ...realAccount, isDemo: true }, resend)).toBe('outbox');
  });

  it('uses the outbox without a key or without a sender', () => {
    expect(chooseEmailDelivery(realAccount, {})).toBe('outbox');
    expect(chooseEmailDelivery(realAccount, { resendApiKey: 're_test' })).toBe('outbox');
    expect(chooseEmailDelivery(realAccount, { emailFrom: resend.emailFrom })).toBe('outbox');
  });
});
