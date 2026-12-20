/** Failure codes every Server Action may return. Expected failures are returned, never thrown. */
export type ActionErrorCode =
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'SLOT_TAKEN'
  | 'PATIENT_ALREADY_BOOKED'
  | 'APPOINTMENT_LIMIT_REACHED'
  | 'CANCELLATION_WINDOW_CLOSED'
  | 'APPOINTMENT_CHANGED'
  | 'RATE_LIMITED'
  | 'UNKNOWN';

export type ActionFailure = {
  ok: false;
  code: ActionErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type ActionResult<T> = { ok: true; data: T } | ActionFailure;

export function actionFailure(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ActionFailure {
  return fieldErrors ? { ok: false, code, message, fieldErrors } : { ok: false, code, message };
}
