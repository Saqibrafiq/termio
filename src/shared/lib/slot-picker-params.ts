import { createLoader, type inferParserType } from 'nuqs/server';
import { parseAsInstant, parseAsPlainDate } from '@/shared/lib/url-parsers';

/**
 * The profile's slot picker lives in the URL: `?week=` (its Monday), `?date=` (the chosen day)
 * and `?slot=` (the chosen start). Search cards link straight to a day or a time.
 */
export const slotPickerParsers = {
  week: parseAsPlainDate,
  date: parseAsPlainDate,
  slot: parseAsInstant,
};

export const loadSlotPickerParams = createLoader(slotPickerParsers);

export type SlotPickerParams = inferParserType<typeof slotPickerParsers>;
