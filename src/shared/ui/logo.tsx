import { cn } from '@/shared/lib/cn';

type LogoProps = {
  className?: string;
  /** `on-hero` for the dark green hero panels: amber tile and light wordmark. */
  variant?: 'default' | 'on-hero';
};

/** Termio mark and wordmark. Wrap it in a link to the home page where it is a link. */
export function Logo({ className, variant = 'default' }: LogoProps) {
  const isOnHero = variant === 'on-hero';
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <span
        aria-hidden
        className={cn(
          'grid size-9 place-items-center rounded-sm font-display text-xl',
          isOnHero ? 'bg-accent-400 text-on-accent' : 'bg-hero-from text-accent-400',
        )}
      >
        T
      </span>
      <span
        className={cn(
          'font-display text-2xl leading-none',
          isOnHero ? 'text-on-hero' : 'text-brand-700',
        )}
      >
        Termio
      </span>
    </span>
  );
}
