export type EmailRecipient = { address: string; isDemo: boolean };

export type EmailDelivery = 'sent' | 'outbox';

/**
 * Where an email goes. Real sending needs a Resend key and a sender, and only ever goes to a
 * real (non-demo) account's own address. Everything else is written to the outbox, which
 * /demo/outbox shows. Demo accounts have made-up addresses, so the demo always uses the outbox.
 */
export function chooseEmailDelivery(
  recipient: EmailRecipient,
  settings: { resendApiKey?: string; emailFrom?: string },
): EmailDelivery {
  return settings.resendApiKey && settings.emailFrom && !recipient.isDemo ? 'sent' : 'outbox';
}
