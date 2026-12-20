import { z } from 'zod';
import { isInstantString } from '@/shared/lib/instant-string';

export const rescheduleAppointmentSchema = z.object({
  appointmentId: z.uuid({ error: 'This appointment could not be found.' }),
  slotStart: z.string().refine(isInstantString, 'Please choose a new time.'),
  /** The version the patient saw; a different one means the appointment changed meanwhile. */
  version: z.coerce.number().int().positive(),
});

export type RescheduleAppointmentInput = z.infer<typeof rescheduleAppointmentSchema>;
