import 'server-only';
import { cache } from 'react';
import { Temporal } from 'temporal-polyfill';
import { groupPatientAppointments } from '@/features/appointments';
import { listPatientAppointments } from '@/features/appointments/server';
import { requireRole } from '@/features/auth/server';

/** The signed-in patient's appointments, sorted into tabs. Loaded once per request. */
export const loadAppointmentLists = cache(async () => {
  const patient = await requireRole('patient');
  const appointments = await listPatientAppointments(patient.id);
  return groupPatientAppointments(appointments, Temporal.Now.instant());
});
