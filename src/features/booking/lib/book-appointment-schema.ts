import { z } from 'zod';
import { isInstantString } from '@/shared/lib/instant-string';

/** Longest reason for visit; the database checks the same limit. */
export const REASON_MAX_LENGTH = 140;

/** The booking form, as posted. Field names match the form controls. */
export const bookAppointmentSchema = z.object({
  doctorSlug: z.string().trim().min(1).max(200),
  slotStart: z.string().refine(isInstantString, 'Please choose a time.'),
  reason: z
    .string()
    .trim()
    .max(REASON_MAX_LENGTH, `Please shorten this to ${REASON_MAX_LENGTH} characters.`)
    .optional()
    .transform((reason) => reason || null),
  acceptsCancellationPolicy: z.literal('on', { error: 'Please confirm to continue.' }),
});

export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;
