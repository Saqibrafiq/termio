import Link from 'next/link';
import { cn } from '@/shared/lib/cn';
import { Logo, buttonVariants } from '@/shared/ui';

/** Slim header for the 404 and error pages: logo and a way back. */
export function StatusHeader() {
  return (
    <header className="mx-auto flex w-full max-w-316 items-center justify-between px-5 py-4 sm:px-8 sm:py-9">
      <Link href="/" className="rounded-sm">
        <Logo />
      </Link>
      <Link
        href="/"
        className={cn(buttonVariants({ variant: 'secondary' }), 'rounded-full max-sm:hidden')}
      >
        Back to Termio
      </Link>
    </header>
  );
}
