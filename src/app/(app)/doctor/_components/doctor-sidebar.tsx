import Link from 'next/link';
import { Suspense } from 'react';
import { Temporal } from 'temporal-polyfill';
import { UserMenu } from '@/features/auth';
import { getSessionUser } from '@/features/auth/server';
import { getLocalToday } from '@/features/schedule';
import { countAppointmentsOn, getDoctorForUser } from '@/features/schedule/server';
import { getShortAddress } from '@/shared/lib/short-address';
import { Logo } from '@/shared/ui/logo';
import { Skeleton } from '@/shared/ui/skeleton';
import { ThemeToggle } from '@/shared/ui/theme-toggle';
import { DoctorSidebarNavigation } from './doctor-sidebar-navigation';
import { SpokenSpace } from '@/shared/ui/spoken-space';

async function SidebarNavigation() {
  const user = await getSessionUser();
  const doctor = user ? await getDoctorForUser(user.id) : null;
  const todayCount = doctor
    ? await countAppointmentsOn({
        doctor,
        date: getLocalToday(Temporal.Now.instant(), doctor.timeZone),
      })
    : null;
  return <DoctorSidebarNavigation todayCount={todayCount} />;
}

async function SidebarFooter() {
  const user = await getSessionUser();
  if (!user) return null;
  const doctor = await getDoctorForUser(user.id);
  return (
    <div className="grid gap-4">
      {doctor && (
        <div className="grid gap-1 rounded-lg bg-on-hero/10 px-4 py-3.5">
          <p className="font-medium">{doctor.practiceName}</p>
          <p className="text-sm text-on-hero/85">{getShortAddress(doctor.address, doctor.city)}</p>
        </div>
      )}
      <UserMenu user={user} appearance="sidebar" />
    </div>
  );
}

/**
 * The doctor portal's sidebar (tablet and up), as in the doctor designs: logo, Today / Week /
 * Availability, the practice, and the account. Phones use the bottom tab bar instead.
 */
export function DoctorSidebar() {
  return (
    <aside
      aria-label="Doctor portal"
      className="sticky top-0 flex h-dvh w-64 shrink-0 flex-col gap-8 bg-hero p-5 text-on-hero max-md:hidden"
    >
      <div className="flex items-start justify-between gap-2 pt-2 pl-2">
        <Link href="/doctor" className="grid gap-1 rounded-sm focus-visible:outline-on-hero">
          <Logo variant="on-hero" />
          <SpokenSpace />
          <span className="pl-12 text-sm text-on-hero/85">Doctor portal</span>
        </Link>
        <ThemeToggle variant="on-hero" />
      </div>
      <Suspense fallback={<DoctorSidebarNavigation todayCount={null} />}>
        <SidebarNavigation />
      </Suspense>
      <div className="mt-auto">
        <Suspense fallback={<Skeleton className="h-36 rounded-lg bg-on-hero/10" />}>
          <SidebarFooter />
        </Suspense>
      </div>
    </aside>
  );
}
