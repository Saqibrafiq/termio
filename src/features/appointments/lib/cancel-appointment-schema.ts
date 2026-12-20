import { z } from 'zod';

export const cancelAppointmentSchema = z.object({
  appointmentId: z.uuid({ error: 'This appointment could not be found.' }),
});

export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;
