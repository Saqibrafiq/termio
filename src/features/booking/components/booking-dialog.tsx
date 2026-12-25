'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/shared/ui/dialog';
import { BookingForm, type BookingFormProps } from './booking-form';
import { BookingNotice, type BookingNoticeProps } from './booking-notice';

function BookingDialogTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <DialogTitle className={className}>{children}</DialogTitle>;
}

export type BookingDialogProps =
  | { form: Omit<BookingFormProps, 'Title' | 'onCancel'>; notice?: never }
  | { notice: BookingNoticeProps; form?: never };

/**
 * Booking as a modal over the doctor profile (intercepted `/book/[slug]`): centred on larger
 * screens, a bottom sheet on phones. Closing goes back to the profile, where the time is kept.
 */
export function BookingDialog(props: BookingDialogProps) {
  // The router keeps a closed modal in memory, with its state, and shows it again when the same
  // time is opened once more. Each opening gets a fresh dialog, or it would come back closed.
  const [opening, setOpening] = useState(0);
  const wasHiddenRef = useRef(false);
  useEffect(() => {
    if (wasHiddenRef.current) setOpening((count) => count + 1);
    return () => {
      wasHiddenRef.current = true;
    };
  }, []);
  return <OpenBookingDialog key={opening} {...props} />;
}

function OpenBookingDialog({ form, notice }: BookingDialogProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(true);
  const hasBookedRef = useRef(false);

  // After a booking, refresh the profile underneath once the modal has gone, so the booked
  // time shows as taken. (Refreshing while the modal is open reloads the full page.)
  useEffect(
    () => () => {
      if (!hasBookedRef.current) return;
      hasBookedRef.current = false;
      setTimeout(() => router.refresh(), 0);
    },
    [router],
  );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
      onOpenChangeComplete={(open) => {
        if (!open) router.back();
      }}
    >
      <DialogContent hasCloseButton className="sm:max-w-150">
        <div aria-hidden className="mx-auto -mt-5 h-1 w-10 rounded-full bg-border sm:hidden" />
        {form ? (
          <BookingForm
            {...form}
            Title={BookingDialogTitle}
            onCancel={() => setIsOpen(false)}
            onBooked={() => {
              hasBookedRef.current = true;
            }}
          />
        ) : (
          <BookingNotice {...notice} Title={BookingDialogTitle} />
        )}
      </DialogContent>
    </Dialog>
  );
}
