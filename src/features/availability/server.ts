import 'server-only';

export {
  countFreeSlots,
  findNextAvailableDays,
  listDoctorSlots,
  listDoctorWeek,
  listWeeklyRules,
  type NextAvailableDay,
} from './api/queries';
