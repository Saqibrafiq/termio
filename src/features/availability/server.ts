import 'server-only';

export {
  countFreeSlots,
  findNextAvailableDays,
  getAvailabilityDoctor,
  getAvailabilitySettings,
  listDoctorSlots,
  listDoctorWeek,
  listWeeklyRules,
  type AvailabilityDoctor,
  type NextAvailableDay,
} from './api/queries';
