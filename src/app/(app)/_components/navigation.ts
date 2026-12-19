import type { UserRole } from '@/features/auth';

export type NavigationItem = {
  href: '/doctors' | '/appointments' | '/doctor';
  label: string;
  /** Shorter label for the mobile tab bar. */
  shortLabel: string;
};

/** Main sections for each role. Signed-out visitors see the patient sections. */
export function getNavigationItems(role: UserRole | null): NavigationItem[] {
  const search: NavigationItem = {
    href: '/doctors',
    label: 'Find a doctor',
    shortLabel: 'Find a doctor',
  };
  return role === 'doctor'
    ? [search, { href: '/doctor', label: 'Schedule', shortLabel: 'Schedule' }]
    : [search, { href: '/appointments', label: 'My appointments', shortLabel: 'Appointments' }];
}

/** True when `pathname` is the item's page or one below it (`/doctor` never matches `/doctors`). */
export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
