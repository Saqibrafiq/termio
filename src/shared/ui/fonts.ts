import { Instrument_Serif, Manrope } from 'next/font/google';

/** Headings and numbers (PLAN.md §7). Self-hosted by next/font, no layout shift. */
export const displayFont = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin', 'latin-ext'],
  variable: '--font-instrument-serif',
  display: 'swap',
});

/** Body text and UI. */
export const sansFont = Manrope({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-manrope',
  display: 'swap',
});

export const fontVariables = `${displayFont.variable} ${sansFont.variable}`;
