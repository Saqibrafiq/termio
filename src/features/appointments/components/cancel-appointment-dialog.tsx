'use client';

import { TriangleAlert } from 'lucide-react';
import { Temporal } from 'temporal-polyfill';
import { formatLongDate, formatTime } from '@/shared/lib/format-date-time';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogIcon,
  DialogTitle,
  type DialogContentProps,
} from '@/shared/ui/dialog';
import type { AppointmentListItem } from '../lib/patient-appointments';

export type CancelAppointmentDialogProps = {
  /** The appointment being cancelled; kept while the dialog animates out. */
  item: AppointmentListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (item: AppointmentListItem) => void;
  finalFocus?: DialogContentProps['finalFocus'];
};

/** "Cancel this appointment?", as in the Cancel dialog design (a bottom sheet on phones). */
export function CancelAppointmentDialog({
  item,
  open,
  onOpenChange,
  onConfirm,
  finalFocus,
}: CancelAppointmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus} className="sm:max-w-150">
        <div aria-hidden className="mx-auto -mt-5 h-1 w-10 rounded-full bg-border sm:hidden" />
        <DialogHeader className="gap-4 pr-0">
          <DialogIcon tone="danger">
            <TriangleAlert strokeWidth={1.75} />
          </DialogIcon>
          <DialogTitle>Cancel this appointment?</DialogTitle>
          <DialogDescription>
            The time goes back to other patients straight away. This can’t be undone.
          </DialogDescription>
        </DialogHeader>
        {item && (
          <div className="flex items-center gap-4 rounded-md bg-surface-2 p-4 sm:px-5">
            <Avatar name={item.doctor.displayName} />
            <div className="grid gap-0.5">
              <p className="font-semibold">
                {formatLongDate(item.date).replace(' ', ', ')} ·{' '}
                {formatTime(Temporal.Instant.from(item.start), item.doctor.timeZone)}
              </p>
              <p className="text-sm text-muted-fg">
                {item.doctor.displayName} · {item.doctor.specialtyName}
              </p>
            </div>
          </div>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" size="lg" />}>
            Keep appointment
          </DialogClose>
          <Button variant="danger" size="lg" onClick={() => item && onConfirm(item)}>
            Cancel appointment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
