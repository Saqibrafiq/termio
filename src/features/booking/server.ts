import 'server-only';

export { bookAppointmentAction } from './api/actions';
export type {
  BookAppointmentResult,
  BookedAppointment,
  SlotOption,
  SlotTakenFailure,
} from './lib/book-appointment-result';
