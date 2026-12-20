/** Matches the `email_kind` database enum. */
export type OutboxMessageKind = 'confirmation' | 'reschedule' | 'cancellation' | 'reminder';

/** One email written to the demo outbox. `sentAt` is an ISO instant. */
export type OutboxMessage = {
  id: string;
  toAddress: string;
  subject: string;
  html: string;
  kind: OutboxMessageKind;
  sentAt: string;
};

export const OUTBOX_KIND_LABELS: Record<OutboxMessageKind, string> = {
  confirmation: 'Booked',
  reschedule: 'Moved',
  cancellation: 'Cancelled',
  reminder: 'Reminder',
};

/**
 * The email's HTML for the preview frame: links open in a new tab instead of loading the app
 * inside the frame.
 */
export function prepareEmailPreview(html: string): string {
  const base = '<base target="_blank">';
  return /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (head) => `${head}${base}`)
    : `${base}${html}`;
}
