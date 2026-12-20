'use client';

import { Clock } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { parseAsStringLiteral, useQueryState, useQueryStates } from 'nuqs';
import { useOptimistic, useRef, useState, useTransition, type ReactNode } from 'react';
import { Temporal } from 'temporal-polyfill';
import { formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import type { SlotPickerTime } from '@/shared/lib/picker-week';
import { isSlotTaken } from '@/shared/lib/slot-taken';
import { DURATION, EASE_OUT, SPRING_GENTLE } from '@/shared/ui/motion/tokens';
import { Tab, Tabs, TabsList, TabsPanel } from '@/shared/ui/tabs';
import { toast } from '@/shared/ui/toaster';
import { cancelAppointmentAction, rescheduleAppointmentAction } from '../api/actions';
import type { CancelAppointmentResult } from '../api/cancel-appointment';
import {
  APPOINTMENT_TABS,
  moveAppointmentItem,
  sortByStart,
  type AppointmentListItem,
  type AppointmentLists as Lists,
  type AppointmentTab,
} from '../lib/patient-appointments';
import type {
  RescheduleAppointmentResult,
  RescheduledAppointment,
} from '../lib/reschedule-appointment-result';
import { rescheduleParsers, type RescheduleWeek } from '../lib/reschedule-params';
import { AppointmentCard, formatTimeRange } from './appointment-card';
import { AppointmentsEmptyState } from './appointments-empty-state';
import { CancelAppointmentDialog } from './cancel-appointment-dialog';
import { RescheduleSheet, type RescheduleFeedback } from './reschedule-sheet';

const TAB_LABELS: Record<AppointmentTab, string> = {
  upcoming: 'Upcoming',
  past: 'Past',
  cancelled: 'Cancelled',
};

const tabParser = parseAsStringLiteral(APPOINTMENT_TABS).withDefault('upcoming');

const CONNECTION_PROBLEM = 'Please check your connection and try again.';

const CANCEL_FAILURE: CancelAppointmentResult = {
  ok: false,
  code: 'UNKNOWN',
  message: `We could not cancel this appointment. ${CONNECTION_PROBLEM}`,
};

const MOVE_FAILURE: RescheduleAppointmentResult = {
  ok: false,
  code: 'UNKNOWN',
  message: `We could not move this appointment. ${CONNECTION_PROBLEM}`,
};

/** Failures the patient can fix by picking another time, in the reopened sheet. */
const PICK_AGAIN_CODES = new Set(['SLOT_TAKEN', 'VALIDATION', 'PATIENT_ALREADY_BOOKED']);

type OptimisticChange =
  { type: 'cancel'; id: string } | { type: 'move'; id: string; start: string; end: string };

const CLOSED_SHEET = { reschedule: null, week: null, date: null, slot: null };

async function moveAppointment(input: {
  appointmentId: string;
  slotStart: string;
  version: number;
}): Promise<RescheduleAppointmentResult> {
  try {
    return await rescheduleAppointmentAction(input);
  } catch {
    return MOVE_FAILURE;
  }
}

/** "Fri 15 Jan, 09:00" in the practice's time zone. */
function formatMoveTarget(start: string, timeZone: string): string {
  const instant = Temporal.Instant.from(start);
  const date = instant.toZonedDateTimeISO(timeZone).toPlainDate().toString();
  return `${formatShortDate(date)}, ${formatTime(instant, timeZone)}`;
}

type CardActions = Pick<Parameters<typeof AppointmentCard>[0], 'onCancel' | 'onReschedule'>;

function AppointmentGroup({
  title,
  items,
  ...actions
}: CardActions & { title?: string; items: AppointmentListItem[] }) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-4">
      {title && (
        <h2 className="font-sans text-sm font-medium tracking-wide text-muted-fg uppercase">
          {title}
        </h2>
      )}
      <ul className="grid gap-4">
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((item) => (
            <m.li
              key={item.id}
              layout
              exit={{
                opacity: 0,
                scale: 0.98,
                transition: { duration: DURATION.base, ease: EASE_OUT },
              }}
              transition={SPRING_GENTLE}
            >
              <AppointmentCard item={item} {...actions} />
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}

export type AppointmentListsProps = {
  lists: Lists;
  /** Today's date at the practices (ISO), for day labels after an optimistic move. */
  today: string;
  /** "Berlin", for "Times shown in Berlin time". */
  timeZoneCity: string;
  /** The week the reschedule sheet shows, when `?reschedule=` names an appointment. */
  rescheduleWeek: RescheduleWeek | null;
  /** Sidebar beside the list (Good to know, Need to see someone else?). */
  aside?: ReactNode;
};

/**
 * The Upcoming / Past / Cancelled tabs (in the URL as `?tab=`). Cancelling and moving change
 * the card at once (`useOptimistic`); the actions refresh the page data in the same round trip,
 * and if one fails the card goes back with an error. A move can be undone from its toast; a
 * time taken meanwhile reopens the sheet with the closest free times.
 */
export function AppointmentLists({
  lists,
  today,
  timeZoneCity,
  rescheduleWeek,
  aside,
}: AppointmentListsProps) {
  const [tab, setTab] = useQueryState('tab', tabParser);
  const [rescheduleParams, setRescheduleParams] = useQueryStates(rescheduleParsers, {
    history: 'replace',
    scroll: false,
  });
  const [changes, addChange] = useOptimistic<OptimisticChange[], OptimisticChange>(
    [],
    (current, change) => [...current, change],
  );
  const [, startTransition] = useTransition();
  const [isOpeningSheet, startOpeningSheet] = useTransition();
  const [cancelItem, setCancelItem] = useState<AppointmentListItem | null>(null);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [rescheduleFeedback, setRescheduleFeedback] = useState<RescheduleFeedback | null>(null);
  const hasConfirmedRef = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const cancelledIds = new Set(
    changes.filter((change) => change.type === 'cancel').map((change) => change.id),
  );
  const upcoming = sortByStart(
    lists.upcoming
      .filter((item) => !cancelledIds.has(item.id))
      .map((item) =>
        changes.reduce(
          (moved, change) =>
            change.type === 'move' && change.id === item.id
              ? moveAppointmentItem(moved, change, today)
              : moved,
          item,
        ),
      ),
  );
  const counts: Record<AppointmentTab, number> = {
    upcoming: upcoming.length,
    past: lists.past.length,
    cancelled: lists.cancelled.length + cancelledIds.size,
  };

  const rescheduleItem =
    lists.upcoming.find((item) => item.id === rescheduleParams.reschedule && item.canChange) ??
    null;
  // Keep the last appointment while the sheet animates out.
  const [sheetItem, setSheetItem] = useState(rescheduleItem);
  if (
    rescheduleItem &&
    (rescheduleItem.id !== sheetItem?.id || rescheduleItem.version !== sheetItem.version)
  ) {
    setSheetItem(rescheduleItem);
  }

  function handleCancelRequest(item: AppointmentListItem) {
    hasConfirmedRef.current = false;
    setCancelItem(item);
    setIsCancelOpen(true);
  }

  function handleCancelConfirm(item: AppointmentListItem) {
    hasConfirmedRef.current = true;
    setIsCancelOpen(false);
    startTransition(async () => {
      addChange({ type: 'cancel', id: item.id });
      let result: CancelAppointmentResult;
      try {
        result = await cancelAppointmentAction(item.id);
      } catch {
        result = CANCEL_FAILURE;
      }
      const description = `${item.doctor.displayName} · ${formatShortDate(item.date)}, ${formatTimeRange(item)}`;
      if (result.ok) {
        toast.success('Appointment cancelled', { description });
      } else {
        toast.error(result.message, { description });
      }
    });
  }

  function handleRescheduleRequest(item: AppointmentListItem) {
    setRescheduleFeedback(null);
    void setRescheduleParams(
      { ...CLOSED_SHEET, reschedule: item.id },
      { shallow: false, startTransition: startOpeningSheet },
    );
  }

  function closeSheet() {
    void setRescheduleParams(CLOSED_SHEET);
  }

  /** Puts the appointment back where it was (the toast's Undo). */
  function handleUndo(original: AppointmentListItem, moved: RescheduledAppointment) {
    const { timeZone } = original.doctor;
    startTransition(async () => {
      addChange({ type: 'move', id: original.id, start: original.start, end: original.end });
      const result = await moveAppointment({
        appointmentId: original.id,
        slotStart: original.start,
        version: moved.version,
      });
      if (result.ok) {
        toast.success(`Moved back to ${formatMoveTarget(original.start, timeZone)}`);
      } else {
        toast.error(`Couldn’t move it back. ${result.message}`);
      }
    });
  }

  function handleMove(item: AppointmentListItem, slot: SlotPickerTime) {
    const { timeZone } = item.doctor;
    closeSheet();
    startTransition(async () => {
      addChange({ type: 'move', id: item.id, start: slot.start, end: slot.end });
      const result = await moveAppointment({
        appointmentId: item.id,
        slotStart: slot.start,
        version: item.version,
      });
      if (result.ok) {
        const moved = result.data;
        toast.success(`Appointment moved to ${formatMoveTarget(moved.start, timeZone)}`, {
          action: { label: 'Undo', onClick: () => handleUndo(item, moved) },
        });
        return;
      }
      if (!PICK_AGAIN_CODES.has(result.code)) {
        toast.error(result.message);
        return;
      }
      // Reopen the sheet on the week of the attempted time, with the reason and alternatives.
      setRescheduleFeedback({
        appointmentId: item.id,
        message: result.message,
        alternatives: isSlotTaken(result) ? result.alternatives : [],
      });
      const date = Temporal.Instant.from(slot.start)
        .toZonedDateTimeISO(timeZone)
        .toPlainDate()
        .toString();
      void setRescheduleParams(
        { reschedule: item.id, week: date, date, slot: null },
        { shallow: false, startTransition: startOpeningSheet },
      );
    });
  }

  const cardActions: CardActions = {
    onCancel: handleCancelRequest,
    onReschedule: handleRescheduleRequest,
  };

  return (
    <Tabs value={tab} onValueChange={(value: AppointmentTab) => void setTab(value)}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <TabsList
          aria-label="Appointments"
          className="w-fit gap-1 rounded-full border border-border bg-surface-raised p-1 max-sm:w-full max-sm:justify-between"
        >
          {APPOINTMENT_TABS.map((value) => (
            <Tab key={value} value={value} count={counts[value]} className="max-sm:flex-1">
              {TAB_LABELS[value]}
            </Tab>
          ))}
        </TabsList>
        <p className="flex items-center gap-2 text-sm text-muted-fg max-sm:hidden">
          <Clock aria-hidden strokeWidth={1.75} className="size-4" />
          Times shown in {timeZoneCity} time
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-12">
        <div ref={panelRef} tabIndex={-1} className="outline-none">
          {APPOINTMENT_TABS.map((value) => (
            <TabsPanel key={value} value={value} className="grid gap-8">
              {value === 'upcoming' ? (
                upcoming.length === 0 ? (
                  <AppointmentsEmptyState tab="upcoming" />
                ) : (
                  <>
                    <AppointmentGroup
                      title="This week"
                      items={upcoming.filter((item) => item.isThisWeek)}
                      {...cardActions}
                    />
                    <AppointmentGroup
                      title="Later"
                      items={upcoming.filter((item) => !item.isThisWeek)}
                      {...cardActions}
                    />
                  </>
                )
              ) : lists[value].length === 0 ? (
                <AppointmentsEmptyState tab={value} />
              ) : (
                <AppointmentGroup items={lists[value]} />
              )}
            </TabsPanel>
          ))}
        </div>
        {aside && <div className="grid gap-6">{aside}</div>}
      </div>
      <CancelAppointmentDialog
        item={cancelItem}
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        onConfirm={handleCancelConfirm}
        // The cancelled card is gone, so focus moves to the list instead of its button.
        finalFocus={() => (hasConfirmedRef.current ? panelRef.current : true)}
      />
      <RescheduleSheet
        item={sheetItem}
        open={rescheduleItem !== null}
        week={rescheduleWeek}
        isOpening={isOpeningSheet}
        feedback={rescheduleFeedback}
        onClose={closeSheet}
        onMove={handleMove}
      />
    </Tabs>
  );
}
