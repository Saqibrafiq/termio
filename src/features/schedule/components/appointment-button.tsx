'use client';

import type { ComponentProps } from 'react';
import { useOpenAppointment } from '../hooks/use-open-appointment';

/** Opens an appointment in the side sheet. Its accessible name says who and when. */
export function AppointmentButton({
  appointmentId,
  ...props
}: Omit<ComponentProps<'button'>, 'onClick' | 'type'> & { appointmentId: string }) {
  const [, setOpenAppointment] = useOpenAppointment();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => void setOpenAppointment(appointmentId)}
      {...props}
    />
  );
}
