import type { ReactNode } from 'react';
import { Badge } from '@/shared/ui/badge';

/**
 * "Book an appointment" on the doctor profile. The heading needs only the cached profile, so it
 * shows at once; the slot picker (BookingPanel) streams in as `children`.
 */
export function BookingCard({
  slotMinutes,
  insuranceSummary,
  children,
}: {
  slotMinutes: number;
  /** "statutory and private insurance". */
  insuranceSummary: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby="book-heading"
      className="grid gap-5 rounded-lg border border-border bg-surface-raised p-5 text-fg shadow-raised sm:p-6"
    >
      <div className="grid gap-1">
        <div className="flex items-start justify-between gap-3">
          <h2 id="book-heading" className="font-display text-2xl leading-tight text-fg">
            Book an appointment
          </h2>
          <Badge className="mt-1">In person</Badge>
        </div>
        <p className="text-sm text-muted-fg">
          {slotMinutes}-minute appointment · {insuranceSummary}
        </p>
      </div>
      {children}
    </section>
  );
}
