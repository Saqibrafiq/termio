export {
  generateSlots,
  type GenerateSlotsInput,
  type Slot,
  type WeeklyRule,
} from '@/shared/lib/generate-slots';
export { OpeningHoursCard } from './components/opening-hours-card';
export {
  getRulesInForce,
  isOpenAt,
  summarizeOpeningHours,
  type OpeningHoursRow,
} from './lib/opening-hours';
