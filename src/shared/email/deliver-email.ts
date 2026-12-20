import 'server-only';
import { Resend } from 'resend';
import { getServerEnvironment } from '@/shared/config/server-env';
import { getDatabase } from '@/shared/db/client';
import { outboxEmails } from '@/shared/db/schema';
import type { AppointmentEmailKind } from './appointment-email-content';
import { chooseEmailDelivery, type EmailDelivery, type EmailRecipient } from './email-delivery';
import type { RenderedEmail } from './render-appointment-email';

/**
 * Sends a rendered email, or writes it to the outbox (see `chooseEmailDelivery`). Resend
 * errors are thrown: callers run this after the response, where they are logged.
 */
export async function deliverEmail({
  recipient,
  email,
  kind,
  appointmentId,
}: {
  recipient: EmailRecipient;
  email: RenderedEmail;
  kind: AppointmentEmailKind;
  appointmentId: string;
}): Promise<EmailDelivery> {
  const { RESEND_API_KEY, EMAIL_FROM } = getServerEnvironment();
  const delivery = chooseEmailDelivery(recipient, {
    resendApiKey: RESEND_API_KEY,
    emailFrom: EMAIL_FROM,
  });

  if (delivery === 'sent' && RESEND_API_KEY && EMAIL_FROM) {
    const { error } = await new Resend(RESEND_API_KEY).emails.send({
      from: EMAIL_FROM,
      to: recipient.address,
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
    if (error) throw new Error(`Resend could not send the ${kind} email: ${error.message}`);
    return 'sent';
  }

  await getDatabase().insert(outboxEmails).values({
    toAddress: recipient.address,
    subject: email.subject,
    html: email.html,
    kind,
    appointmentId,
  });
  return 'outbox';
}
