import { MapPin, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';
import { Card, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import type { DoctorProfile } from '../api/queries';
import { getLanguageLabel } from '../lib/search-options';
import { DoctorTransition } from './doctor-transition';

/** Translucent tag on the green hero, as in the profile design. */
export function HeroTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <li
      className={cn(
        'inline-flex h-8 items-center gap-2 rounded-full bg-on-hero/10 px-3 text-sm text-on-hero',
        className,
      )}
    >
      {children}
    </li>
  );
}

const INSURANCE_DETAILS: Record<string, { label: string; note: string }> = {
  statutory: { label: 'Statutory (GKV)', note: 'All public health insurers' },
  private: { label: 'Private (PKV)', note: 'Including Beihilfe' },
};

/** "Statutory & private", "Statutory only" or "Private only", for the hero tag. */
export function summarizeInsurance(insurance: readonly string[]): string {
  const hasStatutory = insurance.includes('statutory');
  const hasPrivate = insurance.includes('private');
  if (hasStatutory && hasPrivate) return 'Statutory & private';
  return hasStatutory ? 'Statutory only' : 'Private only';
}

/** "statutory and private insurance", for the booking card's description. */
export function describeInsurance(insurance: readonly string[]): string {
  return `${summarizeInsurance(insurance).replace(' & ', ' and ').replace(' only', '').toLowerCase()} insurance`;
}

/**
 * The profile hero: avatar, name, specialty and city, and quick facts. `nextFree` is a tag
 * streamed in separately, because it depends on the current time.
 */
export function DoctorProfileHero({
  doctor,
  nextFree,
}: {
  doctor: DoctorProfile;
  nextFree?: ReactNode;
}) {
  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-4 sm:gap-6">
        <DoctorTransition part="avatar" slug={doctor.slug}>
          <Avatar
            name={doctor.displayName}
            size="lg"
            className="size-14 text-2xl sm:size-21 sm:text-4xl"
          />
        </DoctorTransition>
        <div className="grid gap-1">
          <DoctorTransition part="name" slug={doctor.slug}>
            <h1 className="sm:text-5xl w-fit text-3xl leading-tight text-on-hero">
              {doctor.displayName}
            </h1>
          </DoctorTransition>
          <p className="text-on-hero/85 sm:text-lg">
            {doctor.specialty.name} · {doctor.city}
          </p>
        </div>
      </div>
      <ul aria-label="Quick facts" className="flex flex-wrap gap-2">
        {doctor.isAcceptingNewPatients && (
          <HeroTag>
            <span aria-hidden className="size-2 rounded-full bg-accent-400" />
            Accepting new patients
          </HeroTag>
        )}
        <HeroTag>{summarizeInsurance(doctor.insurance)}</HeroTag>
        <HeroTag>
          <span className="sr-only">
            Speaks {doctor.languages.map(getLanguageLabel).join(', ')}
          </span>
          <span aria-hidden>
            Speaks {doctor.languages.map((code) => code.toUpperCase()).join(' · ')}
          </span>
        </HeroTag>
        {nextFree}
      </ul>
    </div>
  );
}

export function DoctorProfileHeroSkeleton() {
  return (
    <div aria-hidden className="grid gap-6">
      <div className="flex items-center gap-4 sm:gap-6">
        <Skeleton className="size-14 rounded-full bg-on-hero/10 sm:size-21" />
        <div className="grid gap-2">
          <Skeleton className="h-9 w-64 bg-on-hero/10 sm:h-12 sm:w-96" />
          <Skeleton className="h-6 w-48 bg-on-hero/10" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {[184, 136, 128, 200].map((width) => (
          <Skeleton key={width} className="h-8 rounded-full bg-on-hero/10" style={{ width }} />
        ))}
      </div>
    </div>
  );
}

export function DoctorAboutCard({ doctor }: { doctor: DoctorProfile }) {
  return (
    <Card className="grid gap-4">
      <CardTitle className="text-2xl">About</CardTitle>
      <p className="text-lg leading-relaxed">{doctor.bio}</p>
      {doctor.focusTags.length > 0 && (
        <ul aria-label="Focus" className="flex flex-wrap gap-2">
          {doctor.focusTags.map((tag) => (
            <li
              key={tag}
              className="inline-flex h-7 items-center rounded-full bg-brand-50 px-3 text-sm font-medium text-brand-700"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** A drawn street map behind a pin; decorative, the address below carries the meaning. */
function PracticeMap() {
  return (
    <div className="relative overflow-hidden rounded-md bg-surface-2" aria-hidden>
      <svg viewBox="0 0 720 234" className="block h-auto w-full" fill="none">
        <g className="fill-surface-raised">
          <rect x="22" y="22" width="136" height="74" rx="6" />
          <rect x="180" y="22" width="102" height="74" rx="6" />
          <rect x="304" y="22" width="158" height="54" rx="6" />
          <rect x="484" y="22" width="214" height="94" rx="6" />
          <rect x="22" y="128" width="90" height="106" rx="6" />
          <rect x="134" y="118" width="182" height="62" rx="6" />
          <rect x="338" y="118" width="96" height="62" rx="6" />
          <rect x="484" y="138" width="136" height="96" rx="6" />
          <rect x="134" y="202" width="192" height="40" rx="6" />
        </g>
        <g className="stroke-brand-100" strokeWidth="8" strokeLinecap="round">
          <path d="M0 112 H720" />
          <path d="M442 0 V234" />
          <path d="M0 226 L432 70" />
        </g>
      </svg>
      <span className="absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand-600 text-on-brand shadow-raised">
        <MapPin strokeWidth={2} className="size-5" />
      </span>
    </div>
  );
}

export function DoctorPracticeCard({ doctor }: { doctor: DoctorProfile }) {
  const directionsUrl = `https://www.openstreetmap.org/search?query=${encodeURIComponent(doctor.address)}`;
  return (
    <Card className="grid gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <CardTitle className="text-2xl">Practice</CardTitle>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noreferrer"
          className="-my-1 rounded-sm py-1 text-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          Get directions<span className="sr-only"> (OpenStreetMap, opens in a new tab)</span>
        </a>
      </div>
      <PracticeMap />
      <div className="flex gap-3">
        <MapPin aria-hidden strokeWidth={1.75} className="mt-0.5 size-5 shrink-0 text-brand-700" />
        <address className="grid gap-0.5 not-italic">
          <span className="font-medium">
            {doctor.practiceName}, {doctor.address}
          </span>
          {doctor.accessNote && <span className="text-sm text-muted-fg">{doctor.accessNote}</span>}
        </address>
      </div>
    </Card>
  );
}

export function DoctorLanguagesCard({ doctor }: { doctor: DoctorProfile }) {
  return (
    <Card className="grid content-start gap-4">
      <CardTitle className="text-2xl">Languages</CardTitle>
      <ul className="grid gap-3">
        {doctor.languages.map((code) => (
          <li key={code} className="flex items-center gap-3">
            <span
              aria-hidden
              className="inline-flex h-6 min-w-8 items-center justify-center rounded-sm border border-border px-1.5 text-xs text-muted-fg uppercase"
            >
              {code}
            </span>
            {getLanguageLabel(code)}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function DoctorInsuranceCard({ doctor }: { doctor: DoctorProfile }) {
  return (
    <Card className="grid content-start gap-4">
      <CardTitle className="text-2xl">Insurance</CardTitle>
      <ul className="grid gap-4">
        {doctor.insurance.map((type) => {
          const details = INSURANCE_DETAILS[type] ?? { label: type, note: '' };
          return (
            <li key={type} className="flex gap-3">
              <ShieldCheck
                aria-hidden
                strokeWidth={1.75}
                className="mt-0.5 size-5 shrink-0 text-brand-700"
              />
              <div className="grid gap-0.5">
                <span className="font-medium">{details.label}</span>
                {details.note && <span className="text-sm text-muted-fg">{details.note}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Loading state of the profile's left column, card for card. */
export function DoctorDetailsSkeleton() {
  return (
    <div aria-hidden className="grid gap-6">
      <Skeleton className="h-64 rounded-lg" />
      <Skeleton className="h-96 rounded-lg" />
      <div className="grid gap-6 sm:grid-cols-2">
        <Skeleton className="h-48 rounded-lg" />
        <Skeleton className="h-48 rounded-lg" />
      </div>
    </div>
  );
}
