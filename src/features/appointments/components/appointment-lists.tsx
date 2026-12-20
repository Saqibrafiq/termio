'use client';

import { Clock } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useOptimistic, useRef, useState, useTransition, type ReactNode } from 'react';
import { formatShortDate } from '@/shared/lib/format-date-time';
import { DURATION, EASE_OUT, SPRING_GENTLE } from '@/shared/ui/motion/tokens';
import { Tab, Tabs, TabsList, TabsPanel } from '@/shared/ui/tabs';
import { toast } from '@/shared/ui/toaster';
import { cancelAppointmentAction } from '../api/actions';
import type { CancelAppointmentResult } from '../api/cancel-appointment';
import {
  APPOINTMENT_TABS,
  type AppointmentListItem,
  type AppointmentLists as Lists,
  type AppointmentTab,
} from '../lib/patient-appointments';
import { AppointmentCard, formatTimeRange } from './appointment-card';
import { AppointmentsEmptyState } from './appointments-empty-state';
import { CancelAppointmentDialog } from './cancel-appointment-dialog';

const TAB_LABELS: Record<AppointmentTab, string> = {
  upcoming: 'Upcoming',
  past: 'Past',
  cancelled: 'Cancelled',
};

const tabParser = parseAsStringLiteral(APPOINTMENT_TABS).withDefault('upcoming');

const FALLBACK_FAILURE: CancelAppointmentResult = {
  ok: false,
  code: 'UNKNOWN',
  message: 'We could not cancel this appointment. Please check your connection and try again.',
};

function AppointmentGroup({
  title,
  items,
  onCancel,
}: {
  title?: string;
  items: AppointmentListItem[];
  onCancel?: (item: AppointmentListItem) => void;
}) {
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
              <AppointmentCard item={item} onCancel={onCancel} />
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}

export type AppointmentListsProps = {
  lists: Lists;
  /** "Berlin", for "Times shown in Berlin time". */
  timeZoneCity: string;
  /** Sidebar beside the list (Good to know, Need to see someone else?). */
  aside?: ReactNode;
};

/**
 * The Upcoming / Past / Cancelled tabs (in the URL as `?tab=`). Cancelling removes the card
 * at once (`useOptimistic`); the action refreshes the page data in the same round trip, and if
 * it fails the card comes back with an error toast.
 */
export function AppointmentLists({ lists, timeZoneCity, aside }: AppointmentListsProps) {
  const [tab, setTab] = useQueryState('tab', tabParser);
  const [cancelledIds, markCancelled] = useOptimistic<string[], string>([], (ids, id) => [
    ...ids,
    id,
  ]);
  const [, startTransition] = useTransition();
  const [cancelItem, setCancelItem] = useState<AppointmentListItem | null>(null);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const hasConfirmedRef = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const upcoming = lists.upcoming.filter((item) => !cancelledIds.includes(item.id));
  const counts: Record<AppointmentTab, number> = {
    upcoming: upcoming.length,
    past: lists.past.length,
    cancelled: lists.cancelled.length + (lists.upcoming.length - upcoming.length),
  };

  function handleCancelRequest(item: AppointmentListItem) {
    hasConfirmedRef.current = false;
    setCancelItem(item);
    setIsCancelOpen(true);
  }

  function handleCancelConfirm(item: AppointmentListItem) {
    hasConfirmedRef.current = true;
    setIsCancelOpen(false);
    startTransition(async () => {
      markCancelled(item.id);
      let result: CancelAppointmentResult;
      try {
        result = await cancelAppointmentAction(item.id);
      } catch {
        result = FALLBACK_FAILURE;
      }
      const description = `${item.doctor.displayName} · ${formatShortDate(item.date)}, ${formatTimeRange(item)}`;
      if (result.ok) {
        toast.success('Appointment cancelled', { description });
      } else {
        toast.error(result.message, { description });
      }
    });
  }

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
                      onCancel={handleCancelRequest}
                    />
                    <AppointmentGroup
                      title="Later"
                      items={upcoming.filter((item) => !item.isThisWeek)}
                      onCancel={handleCancelRequest}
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
    </Tabs>
  );
}
