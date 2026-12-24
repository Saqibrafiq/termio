import type { UserRole } from '@/features/auth';

export type NavigationHref =
  '/doctors' | '/appointments' | '/doctor' | '/doctor/week' | '/doctor/availability';

export type NavigationItem = {
  href: NavigationHref;
  label: string;
  /** Shorter label for the mobile tab bar. */
  shortLabel: string;
  /** Active only on this exact path (Today at /doctor, not on /doctor/week). */
  isExact?: boolean;
};

/** Main sections for each role. Signed-out visitors see the patient sections. */
export function getNavigationItems(role: UserRole | null): NavigationItem[] {
  if (role === 'doctor') {
    return [
      { href: '/doctor', label: 'Today', shortLabel: 'Today', isExact: true },
      { href: '/doctor/week', label: 'Week', shortLabel: 'Week' },
      { href: '/doctor/availability', label: 'Availability', shortLabel: 'Availability' },
    ];
  }
  return [
    { href: '/doctors', label: 'Find a doctor', shortLabel: 'Find a doctor' },
    { href: '/appointments', label: 'My appointments', shortLabel: 'Appointments' },
  ];
}

/** True when `pathname` is the item's page or one below it (`/doctor` never matches `/doctors`). */
export function isActivePath(pathname: string, href: string, isExact = false): boolean {
  return pathname === href || (!isExact && pathname.startsWith(`${href}/`));
}

/** Whether a navigation item is the current section. */
export function isActiveItem(pathname: string, item: NavigationItem): boolean {
  return isActivePath(pathname, item.href, item.isExact);
}
