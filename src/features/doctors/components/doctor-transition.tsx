import { ViewTransition, type ReactNode } from 'react';

/** Marks a navigation from a doctor's search card to their profile. */
const DOCTOR_TRANSITION = 'doctor-profile';

/** For `transitionTypes` on links that go from a card to its profile. */
export const DOCTOR_TRANSITION_TYPES = [DOCTOR_TRANSITION];

/**
 * Moves a doctor's avatar or name from their search card to their profile (PLAN §7.1). It only
 * runs for links marked with DOCTOR_TRANSITION_TYPES, so filtering and sorting never start it.
 * The look is `.doctor-morph` in globals.css.
 */
export function DoctorTransition({
  part,
  slug,
  children,
}: {
  part: 'avatar' | 'name';
  slug: string;
  children: ReactNode;
}) {
  return (
    <ViewTransition
      name={`doctor-${part}-${slug}`}
      share={{ [DOCTOR_TRANSITION]: `doctor-morph doctor-morph-${part}`, default: 'none' }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
