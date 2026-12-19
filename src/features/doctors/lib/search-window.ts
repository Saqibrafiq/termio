import { Temporal } from 'temporal-polyfill';

export type SearchWindow = { from: Temporal.Instant; to: Temporal.Instant };

function parsePlainDate(value: string): Temporal.PlainDate | null {
  try {
    return Temporal.PlainDate.from(value, { overflow: 'reject' });
  } catch {
    return null;
  }
}

function startOfDay(date: Temporal.PlainDate, timeZone: string): Temporal.Instant {
  return date.toZonedDateTime({ timeZone }).toInstant();
}

/**
 * When results must have a free slot, from the "Available on" date and the "Available this
 * week" toggle. `null` means no time filter (the whole booking horizon). With both set, the
 * window is their overlap, which can be empty: then no doctor matches.
 *
 * "This week" runs from now to the end of Sunday (ISO weeks start on Monday).
 */
export function getSearchWindow({
  date,
  thisWeek,
  now,
  timeZone,
}: {
  date: string | null;
  thisWeek: boolean;
  now: Temporal.Instant;
  timeZone: string;
}): SearchWindow | null {
  const windows: SearchWindow[] = [];

  if (thisWeek) {
    const today = now.toZonedDateTimeISO(timeZone).toPlainDate();
    const nextMonday = today.add({ days: 8 - today.dayOfWeek });
    windows.push({ from: now, to: startOfDay(nextMonday, timeZone) });
  }

  const day = date === null ? null : parsePlainDate(date);
  if (day) {
    windows.push({
      from: startOfDay(day, timeZone),
      to: startOfDay(day.add({ days: 1 }), timeZone),
    });
  }

  if (windows.length === 0) return null;
  return windows.reduce((overlap, window) => ({
    from: Temporal.Instant.compare(overlap.from, window.from) >= 0 ? overlap.from : window.from,
    to: Temporal.Instant.compare(overlap.to, window.to) <= 0 ? overlap.to : window.to,
  }));
}
