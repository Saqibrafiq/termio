import Link from 'next/link';
import { Logo } from '@/shared/ui/logo';
import { ThemeToggle } from '@/shared/ui/theme-toggle';
import { LANDING_LINKS } from './landing-links';
import { LandingMenu } from './landing-menu';

/** Logo, page links and the way into the demo, laid over the top of the green hero. */
export function LandingHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20 sm:px-4 sm:pt-4">
      <div className="mx-auto grid w-full max-w-316 grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-4 sm:px-8 sm:py-6">
        <Link href="/" className="justify-self-start rounded-sm focus-visible:outline-on-hero">
          <Logo variant="on-hero" />
        </Link>
        <nav aria-label="Main" className="flex gap-5 max-md:invisible lg:gap-8">
          {LANDING_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="-my-1 rounded-sm py-1 text-sm font-medium text-on-hero hover:underline focus-visible:outline-on-hero max-md:hidden"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3 justify-self-end">
          <ThemeToggle variant="on-hero" />
          <LandingMenu />
          <Link
            href="/login"
            className="flex h-11 items-center rounded-full bg-on-hero/15 px-5 text-sm font-medium whitespace-nowrap text-on-hero transition-colors duration-(--duration-fast) ease-(--ease-out) hover:bg-on-hero/25 focus-visible:outline-on-hero max-md:hidden"
          >
            Open the demo
          </Link>
        </div>
      </div>
    </header>
  );
}
