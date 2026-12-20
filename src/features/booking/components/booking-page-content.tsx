'use client';

import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { BookingForm, type BookingFormProps } from './booking-form';
import { BookingNotice, type BookingNoticeProps } from './booking-notice';

function BookingPageTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h1 className={cn('font-display text-3xl leading-tight text-fg', className)}>{children}</h1>
  );
}

export type BookingPageContentProps =
  | { form: Omit<BookingFormProps, 'Title' | 'onCancel'>; notice?: never }
  | { notice: BookingNoticeProps; form?: never };

/** Booking on its own page (direct link or refresh of `/book/[slug]`), in a card. */
export function BookingPageContent({ form, notice }: BookingPageContentProps) {
  return (
    <div className="rounded-lg border border-border bg-surface-raised p-5 text-fg shadow-raised sm:p-8">
      {form ? (
        <BookingForm {...form} Title={BookingPageTitle} />
      ) : (
        <BookingNotice {...notice} Title={BookingPageTitle} />
      )}
    </div>
  );
}
