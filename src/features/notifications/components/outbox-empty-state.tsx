import { Mail, Search } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/shared/ui/button';

/** Dashed panel like the other empty states; patients get a way to start booking. */
export function OutboxEmptyState({ canBook }: { canBook: boolean }) {
  return (
    <div className="grid justify-items-center gap-6 rounded-lg border border-dashed border-border px-6 py-12 text-center sm:py-16">
      <div
        aria-hidden
        className="grid size-20 place-items-center rounded-lg bg-brand-50 text-brand-700"
      >
        <Mail strokeWidth={1.75} className="size-8" />
      </div>
      <div className="grid max-w-110 gap-3">
        <h2 className="text-2xl">No emails yet</h2>
        <p className="text-muted-fg sm:text-lg">
          {canBook
            ? 'When you book, move or cancel an appointment, the email we would send shows up here.'
            : 'When your patients book, move or cancel, the emails they get show up here.'}
        </p>
      </div>
      {canBook && (
        <Link href="/doctors" className={buttonVariants({ size: 'lg' })}>
          <Search aria-hidden />
          Find a doctor
        </Link>
      )}
    </div>
  );
}
