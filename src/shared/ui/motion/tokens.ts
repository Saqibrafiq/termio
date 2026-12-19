/**
 * Motion tokens for `motion/react`, mirroring the CSS variables in globals.css
 * (--duration-*, --ease-*). Durations are in seconds, as Motion expects.
 */
export const DURATION = {
  fast: 0.12,
  base: 0.2,
  slow: 0.32,
  /** Success moments only. */
  celebrate: 0.6,
} as const;

/** Entering elements. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
/** Moving elements. */
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

/** Selection indicators (the pill that slides between tabs and options). */
export const SPRING_SNAPPY = { type: 'spring', stiffness: 400, damping: 32 } as const;
/** Sheets and layout reflow. */
export const SPRING_GENTLE = { type: 'spring', stiffness: 260, damping: 26 } as const;
