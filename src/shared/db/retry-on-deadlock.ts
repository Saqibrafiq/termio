import { isDeadlock } from './map-database-error';

/** Attempts at a write that Postgres aborted to break a deadlock. */
const ATTEMPTS = 3;

/**
 * Runs a single-statement write again when Postgres aborts it to break a deadlock (the two
 * exclusion constraints can deadlock two simultaneous writes). The retry sees the other write
 * as committed and fails cleanly, for example with 23P01.
 */
export async function retryOnDeadlock<T>(write: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await write();
    } catch (error) {
      if (!isDeadlock(error) || attempt >= ATTEMPTS) throw error;
    }
  }
}
