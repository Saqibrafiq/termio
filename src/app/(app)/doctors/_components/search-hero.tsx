import { io } from 'next/cache';
import { Temporal } from 'temporal-polyfill';
import { countFreeSlots, findNextAvailableDays } from '@/features/availability/server';
import { getCalendarWeek, NextFreeCard, rankDoctors, SEARCH_TIME_ZONE } from '@/features/doctors';
import { listDoctors } from '@/features/doctors/server';

/** Doctors shown in the hero's "Next free appointments" card. */
const NEXT_FREE_COUNT = 3;

const NO_FILTERS = { query: '', specialty: null, language: [], insurance: null, city: null };

/**
 * "214 free appointments this week". Late on a Sunday this week may have nothing left, so
 * the badge then counts next week instead; with nothing free at all it is left out.
 */
export async function FreeAppointmentsBadge() {
  await io();
  const now = Temporal.Now.instant();
  let label = 'this week';
  let count = await countFreeSlots({
    now,
    ...getCalendarWeek({ now, timeZone: SEARCH_TIME_ZONE }),
  });
  if (count === 0) {
    label = 'next week';
    count = await countFreeSlots({
      now,
      ...getCalendarWeek({ now, timeZone: SEARCH_TIME_ZONE, weeksAhead: 1 }),
    });
  }
  if (count === 0) return null;
  return (
    <p className="inline-flex h-8 w-fit items-center gap-2 rounded-full border border-on-hero/20 bg-on-hero/10 px-3.5 text-sm text-on-hero">
      <span aria-hidden className="size-2 rounded-full bg-accent-400" />
      {count.toLocaleString('en-GB')} free appointments {label}
    </p>
  );
}

/** The doctors with the soonest free appointment overall. */
export async function HeroNextFree({ className }: { className?: string }) {
  await io();
  const now = Temporal.Now.instant();
  const doctors = await listDoctors(NO_FILTERS);
  const nextFreeDays = await findNextAvailableDays({
    doctorIds: doctors.map((doctor) => doctor.id),
    now,
  });
  const { results } = rankDoctors({
    doctors,
    nextFreeDays,
    sort: 'next',
    requireFreeSlot: true,
    page: 1,
  });
  const today = now.toZonedDateTimeISO(SEARCH_TIME_ZONE).toPlainDate();
  return (
    <NextFreeCard
      doctors={results.slice(0, NEXT_FREE_COUNT)}
      today={today.toString()}
      tomorrow={today.add({ days: 1 }).toString()}
      className={className}
    />
  );
}
