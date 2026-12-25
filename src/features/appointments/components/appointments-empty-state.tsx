import { CalendarDays, CalendarX2, History, Search } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button';
import type { AppointmentTab } from '../lib/patient-appointments';

const CONTENT = {
  upcoming: {
    icon: CalendarDays,
    title: 'No upcoming appointments',
    description:
      'When you book a visit, it shows up here with the time, address and everything you need.',
  },
  past: {
    icon: History,
    title: 'No past appointments',
    description: 'Visits you have been to show up here, so you can book the same doctor again.',
  },
  cancelled: {
    icon: CalendarX2,
    title: 'No cancelled appointments',
    description: 'Appointments you or a practice cancel show up here.',
  },
} as const;

/** Dashed panel with a call to action, as in the My appointments · Empty design. */
export function AppointmentsEmptyState({ tab }: { tab: AppointmentTab }) {
  const { icon: Icon, title, description } = CONTENT[tab];
  return (
    <div className="grid justify-items-center gap-6 rounded-lg border border-dashed border-border px-6 py-12 text-center sm:py-16">
      <div
        aria-hidden
        className="grid size-20 place-items-center rounded-lg bg-brand-50 text-brand-700"
      >
        <Icon
          strokeWidth={1.75}
          className={cn('size-8', tab === 'upcoming' && 'motion-safe:animate-rise-in')}
        />
      </div>
      <div className="grid max-w-110 gap-3">
        <h2 className="text-2xl">{title}</h2>
        <p className="text-muted-fg sm:text-lg">{description}</p>
      </div>
      {tab === 'upcoming' && (
        <Link href="/doctors" className={buttonVariants({ size: 'lg' })}>
          <Search aria-hidden />
          Find a doctor
        </Link>
      )}
    </div>
  );
}
