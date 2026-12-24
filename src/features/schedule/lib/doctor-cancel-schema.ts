import { z } from 'zod';

/** Reasons the doctor can pick, with the sentence the patient reads when there's no message. */
export const DOCTOR_CANCEL_REASONS = {
  unavailable: {
    label: 'I’m unavailable at this time',
    sentence: 'The doctor is unavailable at this time.',
  },
  'practice-closed': {
    label: 'The practice is closed',
    sentence: 'The practice is closed at this time.',
  },
  emergency: {
    label: 'An emergency came up',
    sentence: 'The doctor had to attend to an emergency.',
  },
  other: { label: 'Another reason', sentence: null },
} as const;

export type DoctorCancelReason = keyof typeof DOCTOR_CANCEL_REASONS;

export const DOCTOR_CANCEL_MESSAGE_MAX_LENGTH = 140;

export const doctorCancelSchema = z.object({
  appointmentId: z.uuid(),
  reason: z.enum(
    Object.keys(DOCTOR_CANCEL_REASONS) as [DoctorCancelReason, ...DoctorCancelReason[]],
    {
      error: 'Please choose a reason.',
    },
  ),
  message: z
    .string()
    .trim()
    .max(DOCTOR_CANCEL_MESSAGE_MAX_LENGTH, 'Please keep the message to 140 characters.')
    .optional()
    .default(''),
});

export type DoctorCancelInput = z.input<typeof doctorCancelSchema>;

/** What the patient's email quotes: the doctor's message, or the chosen reason as a sentence. */
export function getPatientCancelReason({
  reason,
  message,
}: {
  reason: DoctorCancelReason;
  message: string;
}): string | null {
  return message.trim() || DOCTOR_CANCEL_REASONS[reason].sentence;
}
