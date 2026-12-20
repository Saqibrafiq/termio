import { Temporal } from 'temporal-polyfill';

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;

/** True for a UTC ISO instant such as `2027-01-12T09:20:00Z`, as slot starts are sent. */
export function isInstantString(value: string): boolean {
  if (!ISO_INSTANT.test(value)) return false;
  try {
    Temporal.Instant.from(value);
    return true;
  } catch {
    return false;
  }
}
