import { cn } from '@/shared/lib/cn';

/** Termio mark and wordmark. Wrap it in a link to the home page where it is a link. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <span
        aria-hidden
        className="grid size-9 place-items-center rounded-sm bg-hero-from font-display text-xl text-accent-400"
      >
        T
      </span>
      <span className="font-display text-2xl leading-none text-brand-700">Termio</span>
    </span>
  );
}
