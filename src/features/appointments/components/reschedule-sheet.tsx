'use client';

import { CalendarDays } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useQueryStates } from 'nuqs';
import { useTransition } from 'react';
import { Temporal } from 'temporal-polyfill';
import { cn } from '@/shared/lib/cn';
import { formatLongDate, formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import { getInitialDay, getSlotDate, type SlotPickerTime } from '@/shared/lib/picker-week';
import type { SlotOption } from '@/shared/lib/slot-taken';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Sheet, SheetClose, SheetContent, SheetFooterActions } from '@/shared/ui/sheet';
import { SlotPicker } from '@/shared/ui/slot-picker';
import { timeChipVariants } from '@/shared/ui/time-chip';
import type { AppointmentListItem } from '../lib/patient-appointments';
import { rescheduleParsers, type RescheduleWeek } from '../lib/reschedule-params';

/** Why the last move didn't happen, shown at the top of the reopened sheet. */
export type RescheduleFeedback = {
  appointmentId: string;
  message: string;
  /** The next free times after a taken one. */
  alternatives: SlotOption[];
};

export type RescheduleSheetProps = {
  /** The appointment being moved; kept while the sheet animates out. */
  item: AppointmentListItem | null;
  open: boolean;
  /** The server-loaded week; for another appointment or week it shows as loading. */
  week: RescheduleWeek | null;
  /** True while the sheet's first week is loading. */
  isOpening: boolean;
  feedback: RescheduleFeedback | null;
  onClose: () => void;
  onMove: (item: AppointmentListItem, slot: SlotPickerTime) => void;
};

/** "Thu 14 Jan, 09:40" in the practice's time zone. */
function formatShortDateTime(start: string, timeZone: string): string {
  const instant = Temporal.Instant.from(start);
  const date = instant.toZonedDateTimeISO(timeZone).toPlainDate().toString();
  return `${formatShortDate(date)}, ${formatTime(instant, timeZone)}`;
}

/**
 * Reschedule, as in the Reschedule sheet design: the current time struck through, the slot
 * picker for the same doctor, and "Move to …". A side sheet on larger screens, a bottom sheet
 * on phones. The chosen week, day and time live in the URL like on the doctor profile.
 */
export function RescheduleSheet({
  item,
  open,
  week,
  isOpening,
  feedback,
  onClose,
  onMove,
}: RescheduleSheetProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(rescheduleParsers, {
    history: 'replace',
    scroll: false,
  });

  const timeZone = item?.doctor.timeZone ?? 'Europe/Berlin';
  const isWeekLoaded = week !== null && item !== null && week.appointmentId === item.id;
  const days = isWeekLoaded ? week.days : [];
  const selectedDate = getInitialDay(days, [
    params.date,
    getSlotDate(params.slot, timeZone),
    item?.date ?? null,
  ]);
  const selectedDay = days.find((day) => day.date === selectedDate);
  const selectedSlot =
    selectedDay?.slots.find(
      (slot) => slot.start === params.slot && !slot.isTaken && slot.start !== item?.start,
    ) ?? null;
  const shownFeedback = feedback && item && feedback.appointmentId === item.id ? feedback : null;

  function showWeek(offset: number) {
    if (!week) return;
    const weekStart = Temporal.PlainDate.from(week.weekStart)
      .add({ days: 7 * offset })
      .toString();
    void setParams(
      { week: weekStart, date: null, slot: null },
      { shallow: false, startTransition },
    );
  }

  function chooseAlternative(start: string) {
    const date = getSlotDate(start, timeZone);
    const isShown = days.some((day) => day.date === date);
    if (isShown) {
      void setParams({ date, slot: start });
      return;
    }
    // The alternative is in another week: load it.
    void setParams({ week: date, date, slot: start }, { shallow: false, startTransition });
  }

  const newTime = selectedSlot && selectedDate ? selectedSlot.start : null;
  const status = isOpening || isPending || !isWeekLoaded ? 'loading' : week.status;

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent
        title="Reschedule"
        description={item ? `${item.doctor.displayName} · ${item.doctor.specialtyName}` : null}
        className="sm:max-w-134"
        footer={
          <div className="grid w-full gap-4">
            <p
              aria-live="polite"
              className={cn(
                'flex flex-wrap items-center gap-x-3 gap-y-1 max-sm:rounded-md max-sm:bg-brand-50 max-sm:p-4',
                !newTime && 'max-sm:hidden',
              )}
            >
              <CalendarDays
                aria-hidden
                strokeWidth={1.75}
                className="size-5 text-brand-700 sm:hidden"
              />
              <span className="text-muted-fg">New time</span>
              {newTime && selectedDate ? (
                <>
                  <span className="font-semibold max-sm:hidden">
                    {formatLongDate(selectedDate).replace(' ', ', ')} ·{' '}
                    {formatTime(Temporal.Instant.from(newTime), timeZone)}
                  </span>
                  <span className="text-lg font-semibold sm:hidden">
                    {formatShortDateTime(newTime, timeZone)}
                  </span>
                </>
              ) : (
                <span className="font-semibold">Choose a day and time</span>
              )}
            </p>
            <SheetFooterActions>
              <SheetClose
                render={<Button variant="secondary" size="lg" className="max-sm:hidden" />}
              >
                Cancel
              </SheetClose>
              <Button
                size="lg"
                disabled={!selectedSlot || !item}
                onClick={() => item && selectedSlot && onMove(item, selectedSlot)}
              >
                {newTime
                  ? `Move to ${formatShortDateTime(newTime, timeZone)}`
                  : 'Choose a new time'}
              </Button>
            </SheetFooterActions>
          </div>
        }
      >
        {item && (
          <div className="grid gap-6">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-surface-2 px-4 py-4 sm:px-5">
              <CalendarDays aria-hidden strokeWidth={1.75} className="size-5 text-muted-fg" />
              <span className="text-muted-fg">Currently</span>
              <s className="font-semibold">{formatShortDateTime(item.start, timeZone)}</s>
            </p>

            {shownFeedback && (
              <Alert tone="danger" title={shownFeedback.message} announce="assertive">
                {shownFeedback.alternatives.length > 0 && (
                  <div className="mt-3 grid gap-2">
                    <p>Closest free times:</p>
                    <ul className="flex flex-wrap gap-2">
                      {shownFeedback.alternatives.map((alternative) => (
                        <li key={alternative.start}>
                          <button
                            type="button"
                            className={timeChipVariants()}
                            onClick={() => chooseAlternative(alternative.start)}
                          >
                            {formatShortDateTime(alternative.start, timeZone)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Alert>
            )}

            <SlotPicker
              days={days}
              weekStart={week?.weekStart ?? item.date}
              timeZone={timeZone}
              selectedDate={selectedDate}
              selectedSlot={selectedSlot?.start ?? null}
              onDateChange={(date) => void setParams({ date, slot: null })}
              onSlotChange={(slot) => void setParams({ slot, date: selectedDate })}
              onPreviousWeek={() => showWeek(-1)}
              onNextWeek={() => showWeek(1)}
              canGoBack={isWeekLoaded && week.canGoBack}
              canGoForward={isWeekLoaded && week.canGoForward}
              status={status}
              onRetry={() => startTransition(() => router.refresh())}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
