import { Clock } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { buttonVariants } from '@/shared/ui/button';
import { formatMinute } from '../lib/build-schedule';
import type { ScheduleEntry } from '../lib/schedule-types';
import { AppointmentButton } from './appointment-button';
import { describeEntry } from './describe-entry';

/**
 * The next patient today: name, time and reason, how soon, and Details (opens the sheet).
 * `on-hero` sits inside the green hero (desktop); `card` stands on the page (phones).
 */
export function NextPatientCard({
  entry,
  timeUntil,
  appearance,
}: {
  entry: ScheduleEntry;
  /** "in 12 min" or "now". */
  timeUntil: string;
  appearance: 'on-hero' | 'card';
}) {
  const isOnHero = appearance === 'on-hero';
  return (
    <section
      aria-label="Next patient"
      className={cn(
        'grid gap-5 rounded-lg p-6',
        isOnHero
          ? 'border border-on-hero/15 bg-on-hero/10 text-on-hero'
          : 'border-2 border-brand-600 bg-surface-raised text-fg shadow-soft',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p
          className={cn(
            'text-sm font-medium tracking-wider uppercase',
            isOnHero ? 'text-on-hero/85' : 'text-brand-700',
          )}
        >
          Next patient
        </p>
        <p
          className={cn(
            'flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium',
            isOnHero
              ? 'bg-accent-400 text-on-accent'
              : 'border border-accent-400 bg-accent-50 text-accent-700',
          )}
        >
          <Clock aria-hidden strokeWidth={1.75} className="size-4" />
          {timeUntil}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <Avatar name={entry.patientName} size="lg" />
        <div className="grid min-w-0 gap-1">
          <p className="truncate font-display text-3xl">{entry.patientName}</p>
          <p className={isOnHero ? 'text-on-hero/85' : 'text-muted-fg'}>
            {entry.time} – {formatMinute(entry.endMinute)}
            {entry.reason && ` · ${entry.reason}`}
          </p>
        </div>
      </div>
      <AppointmentButton
        appointmentId={entry.id}
        aria-label={`Details: ${describeEntry(entry)}`}
        className={cn(
          buttonVariants({ size: 'lg' }),
          isOnHero && 'bg-accent-400 text-on-accent hover:bg-accent-400/90 active:bg-accent-400',
        )}
      >
        Details
      </AppointmentButton>
    </section>
  );
}
