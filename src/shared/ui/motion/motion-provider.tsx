'use client';

import { LazyMotion, MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';

const loadMotionFeatures = () => import('./motion-features').then((module) => module.default);

/**
 * Wraps the app once. Animation features load after the page is interactive (LazyMotion),
 * `strict` makes sure components use the small `m.*` elements, and reduced-motion users get
 * no transform or layout animations.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadMotionFeatures} strict>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}
