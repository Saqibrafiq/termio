import { ArrowRight, CalendarPlus, Clock, Info, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';
import { Card, CardTitle } from '@/shared/ui/card';

const TIPS: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Clock,
    title: `Free changes up to ${CANCELLATION_WINDOW_HOURS} h before`,
    description: 'Reschedule or cancel online, no fees.',
  },
  {
    icon: Info,
    title: `Within ${CANCELLATION_WINDOW_HOURS} hours, call the practice`,
    description: 'Online changes are locked so the time isn’t lost.',
  },
  {
    icon: CalendarPlus,
    title: 'Add it to your calendar',
    description: 'One tap exports an .ics file with the address.',
  },
];

/** The rules for changing an appointment, in short. */
export function GoodToKnowCard() {
  return (
    <Card className="grid gap-6 p-6">
      <CardTitle className="text-2xl">Good to know</CardTitle>
      <ul className="grid gap-6">
        {TIPS.map(({ icon: Icon, title, description }) => (
          <li key={title} className="flex gap-4">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-sm bg-brand-50 text-brand-700"
            >
              <Icon strokeWidth={1.75} className="size-5" />
            </span>
            <div className="grid gap-1">
              <p className="font-medium">{title}</p>
              <p className="text-muted-fg">{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** "214 free appointments this week across Erlangen, Nuremberg and Munich." */
export function FindAnotherDoctorCard({
  freeCount,
  week,
}: {
  freeCount: number;
  week: 'this week' | 'next week';
}) {
  return (
    <section className="grid gap-4 rounded-lg bg-brand-50 p-6">
      <h2 className="text-2xl">Need to see someone else?</h2>
      <p className="text-muted-fg">
        {freeCount > 0
          ? `${freeCount.toLocaleString('en-GB')} free appointments ${week} across Erlangen, Nuremberg and Munich.`
          : 'Find free appointments across Erlangen, Nuremberg and Munich.'}
      </p>
      <Link
        href="/doctors"
        className="flex w-fit items-center gap-2 rounded-sm font-medium text-brand-700 hover:text-brand-800"
      >
        Find a doctor
        <ArrowRight aria-hidden strokeWidth={1.75} className="size-4" />
      </Link>
    </section>
  );
}
