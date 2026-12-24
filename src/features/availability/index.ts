export {
  generateSlots,
  type GenerateSlotsInput,
  type Slot,
  type WeeklyRule,
} from '@/shared/lib/generate-slots';
export { AvailabilityEditor } from './components/availability-editor';
export { OpeningHoursCard } from './components/opening-hours-card';
export type { AvailabilitySettings } from './lib/availability-form';
export {
  getRulesInForce,
  isOpenAt,
  summarizeOpeningHours,
  type OpeningHoursRow,
} from './lib/opening-hours';
