'use client';

import Link from 'next/link';
import { useState, type ComponentProps } from 'react';
import { DOCTOR_TRANSITION_TYPES } from './doctor-transition';

/**
 * Link to a profile with a day or time chosen. A card has up to four of these, each with its own
 * URL, so the profile is loaded ahead only once someone points at, touches or focuses one.
 */
export function DoctorTimeLink(props: ComponentProps<typeof Link>) {
  const [isLikelyNext, setIsLikelyNext] = useState(false);
  const handleIntent = () => setIsLikelyNext(true);
  return (
    <Link
      {...props}
      prefetch={isLikelyNext ? true : null}
      transitionTypes={DOCTOR_TRANSITION_TYPES}
      onPointerEnter={handleIntent}
      onFocus={handleIntent}
    />
  );
}
