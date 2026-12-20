/**
 * The hero's "When" field holds one value for two URL params: no time filter, this week, or
 * an ISO date.
 */
export const ANY_TIME = '';
export const THIS_WEEK = 'this-week';

export function getWhenValue(search: { date: string | null; thisWeek: boolean }): string {
  if (search.date !== null) return search.date;
  return search.thisWeek ? THIS_WEEK : ANY_TIME;
}

export function parseWhenValue(value: string): { date: string | null; thisWeek: boolean } {
  if (value === THIS_WEEK) return { date: null, thisWeek: true };
  return { date: value === ANY_TIME ? null : value, thisWeek: false };
}
