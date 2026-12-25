import { REPOSITORY_URL } from '@/shared/config/links';

/** Links in the landing page's header and phone menu. */
export const LANDING_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#how-its-built', label: 'How it’s built' },
  { href: REPOSITORY_URL, label: 'GitHub' },
] as const;
