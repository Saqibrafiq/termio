'use client';

import { CalendarDays, Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { Temporal } from 'temporal-polyfill';
import { CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';
import { cn } from '@/shared/lib/cn';
import { formatLongDate, formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import { Badge } from '@/shared/ui/badge';
import { Button, buttonVariants } from '@/shared/ui/button';
import { getInitialDay, getSlotDate, type SlotPickerDay } from '@/shared/lib/picker-week';
import { slotPickerParsers } from '@/shared/lib/slot-picker-params';
import { SlotPicker } from '@/shared/ui/slot-picker';

export type BookingPanelProps = {
  doctor: {
    slug: string;
    displayName: string;
    slotMinutes: number;
    /** "statutory and private insurance". */
    insuranceSummary: string;
  };
  timeZone: string;
  weekStart: string;
  days: readonly SlotPickerDay[];
  canGoBack: boolean;
  canGoForward: boolean;
  /** `error` when the week couldn't be loaded. */
  status: 'ready' | 'error';
  className?: string;
};

/** The booking page for a chosen slot (a placeholder until the booking flow lands). */
export function getBookingHref(slug: string, slot: string): string {
  return `/book/${slug}?${new URLSearchParams({ slot }).toString()}`;
}

/**
 * "Book an appointment" on the doctor profile: the slot picker, a summary of the chosen time
 * and the way on to booking. The choice lives in the URL; changing week loads it from the
 * server, choosing a day or time only updates the URL.
 */
export function BookingPanel({
  doctor,
  timeZone,
  weekStart,
  days,
  canGoBack,
  canGoForward,
  status,
  className,
}: BookingPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(slotPickerParsers, {
    history: 'replace',
    scroll: false,
  });

  const selectedDate = getInitialDay(days, [params.date, getSlotDate(params.slot, timeZone)]);
  const selectedDay = days.find((day) => day.date === selectedDate);
  const selectedSlot =
    selectedDay?.slots.find((slot) => slot.start === params.slot && !slot.isTaken) ?? null;

  function showWeek(offset: number) {
    const week = Temporal.PlainDate.from(weekStart)
      .add({ days: 7 * offset })
      .toString();
    void setParams(
      { week, date: null, slot: null },
      { shallow: false, history: 'push', startTransition },
    );
  }

  const slotStart = selectedSlot ? Temporal.Instant.from(selectedSlot.start) : null;
  const slotTime = slotStart ? formatTime(slotStart, timeZone) : null;

  return (
    <section
      aria-labelledby="book-heading"
      className={cn(
        'grid gap-5 rounded-lg border border-border bg-surface-raised p-5 text-fg shadow-raised sm:p-6',
        className,
      )}
    >
      <div className="grid gap-1">
        <div className="flex items-start justify-between gap-3">
          <h2 id="book-heading" className="font-display text-2xl leading-tight text-fg">
            Book an appointment
          </h2>
          <Badge className="mt-1">In person</Badge>
        </div>
        <p className="text-sm text-muted-fg">
          {doctor.slotMinutes}-minute appointment · {doctor.insuranceSummary}
        </p>
      </div>

      <SlotPicker
        days={days}
        weekStart={weekStart}
        timeZone={timeZone}
        selectedDate={selectedDate}
        selectedSlot={selectedSlot?.start ?? null}
        onDateChange={(date) => void setParams({ date, slot: null })}
        onSlotChange={(slot) => void setParams({ slot, date: selectedDate })}
        onPreviousWeek={() => showWeek(-1)}
        onNextWeek={() => showWeek(1)}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        status={isPending ? 'loading' : status}
        onRetry={() => startTransition(() => router.refresh())}
      />

      {selectedSlot && selectedDate && slotTime && (
        <div aria-live="polite" className="flex items-center gap-4 rounded-md bg-brand-50 p-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-sm bg-surface-raised text-brand-700">
            <CalendarDays aria-hidden strokeWidth={1.75} className="size-5" />
          </span>
          <div className="grid gap-0.5">
            <p className="font-medium">
              {formatLongDate(selectedDate).replace(' ', ', ')} · {slotTime}
            </p>
            <p className="text-sm text-muted-fg">
              {doctor.slotMinutes} min with {doctor.displayName}
            </p>
          </div>
        </div>
      )}

      {selectedSlot && selectedDate ? (
        <Link
          href={getBookingHref(doctor.slug, selectedSlot.start)}
          // Prefetching this link breaks the intercepted modal in production builds with Cache
          // Components (Next 16.5): the router falls back to a full page load.
          prefetch={false}
          className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
        >
          Continue with {formatShortDate(selectedDate)}, {slotTime}
        </Link>
      ) : (
        <Button size="lg" className="w-full" disabled>
          Choose a time to continue
        </Button>
      )}

      <p className="flex items-center justify-center gap-2 text-center text-xs text-muted-fg">
        <Check aria-hidden strokeWidth={2} className="size-4 shrink-0 text-brand-700" />
        No payment needed · free cancellation up to {CANCELLATION_WINDOW_HOURS} h before
      </p>
    </section>
  );
}
