import { ArrowRight, CircleCheck, Clock, Search, type LucideIcon } from 'lucide-react';
import { DemoLoginButtons } from '@/features/auth';
import { CASE_STUDY_URL, REPOSITORY_URL } from '@/shared/config/links';
import { CANCELLATION_WINDOW_HOURS } from '@/shared/config/policies';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button';
import { AppFooter } from '../_components/app-footer';
import { LandingHeader } from './_components/landing-header';
import { SlotPickerPreview } from './_components/slot-picker-preview';

type Step = { title: string; description: string; icon: LucideIcon; isHighlighted?: boolean };

const STEPS: Step[] = [
  {
    title: 'Find',
    description:
      'Filter by specialty, language, insurance and city. Every card shows the next free time.',
    icon: Search,
  },
  {
    title: 'Pick a time',
    description: 'Choose a day, then a time. Free times come straight from the doctor’s calendar.',
    icon: Clock,
    isHighlighted: true,
  },
  {
    title: 'Done',
    description: `Confirm in one step. Reschedule or cancel up to ${CANCELLATION_WINDOW_HOURS} hours before.`,
    icon: CircleCheck,
  },
];

const TECHNOLOGIES = ['Next.js', 'TypeScript', 'Postgres', 'Playwright'];

const eyebrowClasses = 'text-xs font-semibold tracking-wide text-brand-700 uppercase sm:text-sm';

function StepCard({
  number,
  title,
  description,
  icon: Icon,
  isHighlighted = false,
}: Step & { number: string }) {
  return (
    <li
      className={cn(
        'relative flex gap-4 rounded-lg p-5 sm:p-6 md:flex-col md:gap-6',
        isHighlighted ? 'bg-hero text-on-hero' : 'border border-border bg-surface-raised',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-12 shrink-0 place-items-center rounded-md [&_svg]:size-6',
          isHighlighted ? 'bg-accent-400 text-on-accent' : 'bg-brand-50 text-brand-700',
        )}
      >
        <Icon strokeWidth={1.75} />
      </span>
      {/* The list already counts the steps for screen readers. */}
      <span
        aria-hidden
        className={cn(
          'absolute top-6 right-6 font-display text-4xl leading-none max-md:hidden',
          isHighlighted ? 'text-on-hero/60' : 'text-brand-500',
        )}
      >
        {number}
      </span>
      <div className="grid gap-1 md:gap-3">
        <h3 className="text-xl leading-tight md:text-2xl">
          <span aria-hidden className="md:hidden">
            {number} ·{' '}
          </span>
          {title}
        </h3>
        <p className={isHighlighted ? 'text-on-hero/90' : 'text-muted-fg'}>{description}</p>
      </div>
    </li>
  );
}

/** The public start page: what Termio is, two ways into the demo, and how it is built. */
export default function LandingPage() {
  return (
    <div className="relative flex flex-1 flex-col">
      <LandingHeader />
      <main id="main" className="grid gap-20 pb-20 md:gap-28 md:pb-28">
        <div>
          <section
            aria-labelledby="landing-heading"
            className="bg-hero px-5 pt-22 pb-10 text-on-hero max-sm:rounded-b-xl sm:mx-4 sm:mt-4 sm:rounded-xl sm:pt-36 md:pb-82 md:text-center"
          >
            <div className="grid gap-8 sm:mx-auto sm:max-w-160 md:justify-items-center">
              <p className="inline-flex items-center gap-2 justify-self-start rounded-full border border-on-hero/30 px-4 py-1 text-sm md:justify-self-center">
                <span aria-hidden className="size-2 shrink-0 rounded-full bg-accent-400" />
                <span>
                  Open-source demo · fictional doctors
                  <span className="max-md:hidden"> in Erlangen, Nuremberg & Munich</span>
                </span>
              </p>
              <h1
                id="landing-heading"
                className="text-4xl leading-none md:text-display md:leading-none"
              >
                Book a doctor in <em className="block text-accent-400">under a minute.</em>
              </h1>
              <p className="text-lg text-on-hero/90 md:text-xl">
                Real availability. No phone queues. No double-booking.
              </p>
              <DemoLoginButtons />
            </div>
          </section>
          <div className="relative px-4 pt-8 sm:px-8 md:-mt-72 md:pt-0">
            <SlotPickerPreview />
          </div>
        </div>

        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="mx-auto grid w-full max-w-316 scroll-mt-10 gap-8 px-4 sm:px-8 md:gap-10"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <div className="grid gap-3">
              <p className={eyebrowClasses}>How it works</p>
              <h2 id="how-it-works-heading" className="text-3xl leading-tight text-fg md:text-4xl">
                Three steps, no phone call.
              </h2>
            </div>
            <p className="text-sm text-muted-fg max-md:hidden">
              Everything below works in the live demo.
            </p>
          </div>
          <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
            {STEPS.map((step, index) => (
              <StepCard key={step.title} {...step} number={`0${index + 1}`} />
            ))}
          </ol>
        </section>

        <section
          id="how-its-built"
          aria-labelledby="how-its-built-heading"
          className="mx-auto w-full max-w-316 scroll-mt-10 px-4 sm:px-8"
        >
          <div className="grid gap-6 rounded-lg border border-border bg-surface-raised p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-12 md:p-10">
            <div className="grid gap-3">
              <p className={eyebrowClasses}>How it’s built</p>
              <h2 id="how-its-built-heading" className="text-2xl leading-tight text-fg md:text-3xl">
                Small, typed and tested.
              </h2>
              <p className="max-w-3xl text-muted-fg">
                A Postgres exclusion constraint makes it impossible for two people to book the same
                time. End-to-end tests cover the whole flow.
              </p>
              <ul aria-label="Main technologies" className="mt-1 flex flex-wrap gap-2">
                {TECHNOLOGIES.map((technology) => (
                  <li
                    key={technology}
                    className="rounded-full border border-border bg-surface-2 px-4 py-1.5 text-sm font-medium text-fg"
                  >
                    {technology}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
              <a
                href={CASE_STUDY_URL}
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              >
                <ArrowRight aria-hidden />
                Read the case study
              </a>
              <a href={REPOSITORY_URL} className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
                View on GitHub
              </a>
            </div>
          </div>
        </section>
      </main>
      <AppFooter width="landing" />
    </div>
  );
}
