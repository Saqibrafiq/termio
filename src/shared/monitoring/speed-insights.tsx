'use client';

import { SpeedInsights as VercelSpeedInsights } from '@vercel/speed-insights/next';
import { stripQuery } from './scrub-event';

/** Core Web Vitals from real visits. Sends the page address without its query string. */
export function SpeedInsights() {
  return <VercelSpeedInsights beforeSend={(event) => ({ ...event, url: stripQuery(event.url) })} />;
}
