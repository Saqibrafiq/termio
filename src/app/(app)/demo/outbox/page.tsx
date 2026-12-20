import { Info } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SEARCH_TIME_ZONE } from '@/features/doctors';
import { requireSignedIn } from '@/features/auth/server';
import { OutboxEmptyState, OutboxList } from '@/features/notifications';
import { listOutboxMessages } from '@/features/notifications/server';
import { Skeleton } from '@/shared/ui/skeleton';
import { AppHero } from '../../_components/app-hero';

export const metadata: Metadata = { title: 'Demo outbox' };

async function Outbox() {
  const viewer = await requireSignedIn();
  const messages = await listOutboxMessages(viewer);
  return messages.length > 0 ? (
    <OutboxList messages={messages} timeZone={SEARCH_TIME_ZONE} />
  ) : (
    <OutboxEmptyState canBook={viewer.role === 'patient'} />
  );
}

function OutboxSkeleton() {
  return (
    <div aria-hidden className="grid gap-4">
      <Skeleton className="h-28 rounded-lg" />
      <Skeleton className="h-28 rounded-lg" />
      <Skeleton className="h-28 rounded-lg" />
    </div>
  );
}

/**
 * Emails "sent" in demo mode: confirmations, moves, cancellations and reminders, rendered as
 * the patient would see them. Demo accounts have made-up addresses, so nothing leaves the app.
 */
export default function OutboxPage() {
  return (
    <>
      <AppHero>
        <div className="grid max-w-180 gap-4 pt-6 sm:gap-5 sm:pt-16">
          <h1 className="text-4xl leading-tight text-on-hero">Demo outbox</h1>
          <p className="text-lg text-on-hero/85">
            The emails Termio sends about appointments. In this demo nothing leaves the app: every
            email lands here instead.
          </p>
        </div>
      </AppHero>
      <main id="main" className="mx-auto grid w-full max-w-200 gap-6 px-5 py-8 sm:px-8 sm:py-12">
        <p className="flex items-start gap-2 text-sm text-muted-fg">
          <Info aria-hidden strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
          Reminders go out about 24 hours before an appointment. Newest emails are first.
        </p>
        <Suspense fallback={<OutboxSkeleton />}>
          <Outbox />
        </Suspense>
      </main>
    </>
  );
}
