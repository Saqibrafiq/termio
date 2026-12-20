import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';

/** Longest reason for visit; the database checks the same limit. */
export const REASON_MAX_LENGTH = 140;

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;

function isInstant(value: string): boolean {
  if (!ISO_INSTANT.test(value)) return false;
  try {
    Temporal.Instant.from(value);
    return true;
  } catch {
    return false;
  }
}

/** The booking form, as posted. Field names match the form controls. */
export const bookAppointmentSchema = z.object({
  doctorSlug: z.string().trim().min(1).max(200),
  slotStart: z.string().refine(isInstant, 'Please choose a time.'),
  reason: z
    .string()
    .trim()
    .max(REASON_MAX_LENGTH, `Please shorten this to ${REASON_MAX_LENGTH} characters.`)
    .optional()
    .transform((reason) => reason || null),
  acceptsCancellationPolicy: z.literal('on', { error: 'Please confirm to continue.' }),
});

export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;
