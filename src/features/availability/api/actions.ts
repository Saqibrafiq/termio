'use server';

import 'server-only';
import { refresh, updateTag } from 'next/cache';
import { Temporal } from 'temporal-polyfill';
import { getSessionUser } from '@/shared/auth/session';
import type { SaveAvailabilityInput } from '../lib/availability-form';
import { saveAvailability, type SaveAvailabilityResult } from './save-availability';

/**
 * Saves the doctor's weekly hours, appointment length and time off. Returns a typed result;
 * expected failures are never thrown. The cached public profile is updated at once (its slot
 * length), and free times are computed fresh on every request.
 */
export async function saveAvailabilityAction(
  input: SaveAvailabilityInput,
): Promise<SaveAvailabilityResult> {
  const result = await saveAvailability({
    input,
    user: await getSessionUser(),
    now: Temporal.Now.instant(),
  });
  if (result.ok) {
    updateTag(`doctor:${result.data.doctorId}`);
    refresh();
  }
  return result;
}
