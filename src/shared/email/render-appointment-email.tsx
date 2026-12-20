import { render } from '@react-email/render';
import { AppointmentEmail } from './appointment-email';
import {
  getAppointmentEmailContent,
  type AppointmentEmailDetails,
} from './appointment-email-content';

export type RenderedEmail = { subject: string; html: string; text: string };

/** Turns appointment details into a ready-to-send email: subject, HTML and a plain-text part. */
export async function renderAppointmentEmail(
  details: AppointmentEmailDetails,
): Promise<RenderedEmail> {
  const content = getAppointmentEmailContent(details);
  const email = <AppointmentEmail content={content} doctor={details.doctor} />;
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);
  return { subject: content.subject, html, text };
}
