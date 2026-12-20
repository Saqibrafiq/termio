import 'server-only';

export { bookAppointmentAction } from './api/actions';
export type {
  BookAppointmentResult,
  BookedAppointment,
  SlotOption,
  SlotTakenFailure,
} from './api/book-appointment';
