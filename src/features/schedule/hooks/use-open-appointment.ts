'use client';

import { useQueryState } from 'nuqs';
import { scheduleParsers } from '../lib/schedule-params';

/**
 * The appointment open in the side sheet (`?appointment=`). Changing it stays on the client:
 * the page already has every appointment it shows.
 */
export function useOpenAppointment() {
  return useQueryState('appointment', scheduleParsers.appointment);
}
