/**
 * Turns the Postgres errors that the app expects into domain codes.
 * Anything else is a bug and is returned as `UNKNOWN` (callers rethrow or log it).
 */
export type DatabaseErrorCode = 'SLOT_TAKEN' | 'PATIENT_ALREADY_BOOKED' | 'UNKNOWN';

const EXCLUSION_VIOLATION = '23P01';

const codeByConstraint: Record<string, DatabaseErrorCode> = {
  appointments_no_doctor_overlap: 'SLOT_TAKEN',
  appointments_no_patient_overlap: 'PATIENT_ALREADY_BOOKED',
};

type PostgresErrorShape = { code?: unknown; constraint_name?: unknown; cause?: unknown };

function findPostgresError(error: unknown): PostgresErrorShape | undefined {
  // Drizzle wraps driver errors in `DrizzleQueryError` with the original as `cause`.
  let current: unknown = error;
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    const candidate = current as PostgresErrorShape;
    if (typeof candidate.code === 'string') return candidate;
    current = candidate.cause;
  }
  return undefined;
}

export function mapDatabaseError(error: unknown): DatabaseErrorCode {
  const postgresError = findPostgresError(error);
  if (postgresError?.code !== EXCLUSION_VIOLATION) return 'UNKNOWN';
  const constraint =
    typeof postgresError.constraint_name === 'string' ? postgresError.constraint_name : '';
  return codeByConstraint[constraint] ?? 'UNKNOWN';
}

const DEADLOCK_DETECTED = '40P01';

/**
 * True when Postgres aborted the statement to break a deadlock. Two concurrent bookings can
 * wait on each other across the doctor and patient exclusion constraints; Postgres then
 * aborts one. Nothing was written, so the statement can safely run again.
 */
export function isDeadlock(error: unknown): boolean {
  return findPostgresError(error)?.code === DEADLOCK_DETECTED;
}
