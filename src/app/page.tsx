import Link from 'next/link';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { buttonVariants } from '@/shared/ui/button';
import { Logo } from '@/shared/ui/logo';
import { ThemeToggle } from '@/shared/ui/theme-toggle';

export default function LandingPage() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-316 items-center justify-between px-5 py-4 sm:px-8 sm:py-9">
        <Logo />
        <ThemeToggle />
      </header>
      <main
        id="main"
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24"
      >
        <Badge tone="warning" className="self-start">
          Rebuild in progress
        </Badge>
        <h1 className="text-4xl text-fg">
          Book a doctor in <em className="text-accent-600">under a minute.</em>
        </h1>
        <p className="text-lg text-muted-fg">
          Real availability. No phone queues. No double-booking.
        </p>
        <Link href="/login" className={cn(buttonVariants({ size: 'lg' }), 'self-start')}>
          Try the demo
        </Link>
      </main>
    </>
  );
}
