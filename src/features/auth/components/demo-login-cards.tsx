'use client';

import { ArrowRight, LoaderCircle, Stethoscope, UserRound, type LucideIcon } from 'lucide-react';
import { useActionState } from 'react';
import type { ActionResult } from '@/shared/lib/action-result';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { Avatar } from '@/shared/ui/avatar';
import { continueAsDoctorAction, continueAsPatientAction } from '../api/actions';
import { SpokenSpace } from '@/shared/ui/spoken-space';

type RoleCardProps = {
  title: string;
  personName: string;
  description: string;
  icon: LucideIcon;
  action: (formData: FormData) => Promise<ActionResult<never>>;
  /** The recommended role gets the brand border and a filled icon and arrow. */
  isHighlighted?: boolean;
};

function RoleCard({
  title,
  personName,
  description,
  icon: Icon,
  action,
  isHighlighted = false,
}: RoleCardProps) {
  const [state, formAction, isPending] = useActionState<ActionResult<never> | null, FormData>(
    (_previous, formData) => {
      // Read at submit time, so it works even before the page has fully streamed in.
      const returnTo = new URLSearchParams(window.location.search).get('returnTo');
      if (returnTo) formData.set('returnTo', returnTo);
      return action(formData);
    },
    null,
  );

  return (
    <form action={formAction} className="grid gap-3">
      <button
        type="submit"
        aria-busy={isPending || undefined}
        disabled={isPending}
        className={cn(
          'group flex w-full cursor-pointer items-center gap-4 rounded-lg bg-surface-raised p-5 text-left sm:gap-5 sm:p-6',
          'transition-[border-color,box-shadow,transform] duration-(--duration-fast) ease-(--ease-out)',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
          'active:scale-[0.99] disabled:cursor-progress',
          isHighlighted
            ? 'border-2 border-brand-500 shadow-raised'
            : 'border border-border shadow-soft hover:border-brand-500',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'grid size-13 shrink-0 place-items-center rounded-md sm:size-16 [&_svg]:size-6 sm:[&_svg]:size-7',
            isHighlighted ? 'bg-brand-600 text-on-brand' : 'bg-brand-50 text-brand-700',
          )}
        >
          <Icon strokeWidth={1.75} />
        </span>
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="font-display text-xl leading-tight text-fg sm:text-2xl">{title}</span>
          <SpokenSpace />
          <span className="flex items-center gap-2 font-medium text-brand-700">
            <Avatar name={personName} className="size-6 text-xs max-sm:hidden" />
            {personName}
          </span>
          <SpokenSpace />
          <span className="text-sm text-muted-fg">{description}</span>
        </span>
        <span
          aria-hidden
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-full [&_svg]:size-5',
            'transition-transform duration-(--duration-fast) ease-(--ease-out) group-hover:translate-x-0.5',
            isHighlighted
              ? 'bg-brand-600 text-on-brand max-sm:bg-transparent max-sm:text-brand-700'
              : 'bg-surface-2 text-fg max-sm:bg-transparent',
          )}
        >
          {isPending ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
        </span>
      </button>
      {state && !state.ok && <Alert tone="danger" announce="assertive" title={state.message} />}
    </form>
  );
}

/**
 * The two demo entry points on /login. Neither asks for a password. `?returnTo=` brings a
 * patient back to where they were, such as a booking.
 */
export function DemoLoginCards() {
  return (
    <div className="grid gap-4 sm:gap-5">
      <RoleCard
        title="Continue as patient"
        personName="Jonas Weber (Demo)"
        description="Your own fictional patient. Find doctors, book, reschedule and cancel appointments."
        icon={UserRound}
        action={continueAsPatientAction}
        isHighlighted
      />
      <RoleCard
        title="Continue as doctor"
        personName="Dr. Lena Hoffmann"
        description="See today’s schedule, the week and manage availability."
        icon={Stethoscope}
        action={continueAsDoctorAction}
      />
    </div>
  );
}
