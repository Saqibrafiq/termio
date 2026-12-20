import 'server-only';
import { Temporal } from 'temporal-polyfill';
import { getHomePath } from '@/features/auth';
import { getSessionUser } from '@/features/auth/server';
import { type BookingPageContentProps } from '@/features/booking';
import { loadSlotPickerParams } from '@/shared/lib/slot-picker-params';
import { getDoctorProfileHref } from '@/features/doctors';
import { getDoctorBySlug } from '@/features/doctors/server';

/** The login page, coming back to this booking afterwards. */
function getLoginHref(slug: string, slot: string): string {
  const returnTo = `/book/${slug}?${new URLSearchParams({ slot }).toString()}`;
  return `/login?${new URLSearchParams({ returnTo }).toString()}`;
}

/**
 * What `/book/[slug]` shows, for the modal and the full page alike: the form, or a notice
 * when the visitor can't book (signed out, a doctor, no time chosen). Null for an unknown
 * doctor. Whether the time is still free is checked when booking.
 */
export async function loadBooking({
  params,
  searchParams,
}: PageProps<'/book/[slug]'>): Promise<BookingPageContentProps | null> {
  const { slug } = await params;
  const { slot } = loadSlotPickerParams(await searchParams);
  const [doctor, user] = await Promise.all([getDoctorBySlug(slug), getSessionUser()]);
  if (!doctor) return null;

  const profileHref = getDoctorProfileHref(doctor.slug, slot ? { slot } : undefined);
  if (!slot) {
    return {
      notice: {
        title: 'Choose a time first',
        message: `Pick a free time on ${doctor.displayName}’s profile, then confirm it here.`,
        action: { href: profileHref, label: 'See free times' },
      },
    };
  }
  if (!user) {
    return {
      notice: {
        title: 'Sign in to book',
        message: 'Continue as a demo patient. Your chosen time is kept.',
        action: { href: getLoginHref(doctor.slug, slot), label: 'Continue as patient' },
      },
    };
  }
  if (user.role !== 'patient') {
    return {
      notice: {
        title: 'Only patients can book',
        message: 'You’re signed in as a doctor. Sign in as a demo patient to book appointments.',
        action: { href: getHomePath(user.role), label: 'Go to your schedule' },
      },
    };
  }

  const start = Temporal.Instant.from(slot);
  return {
    form: {
      doctor: {
        slug: doctor.slug,
        displayName: doctor.displayName,
        specialtyName: doctor.specialty.name,
        practiceName: doctor.practiceName,
        address: doctor.address,
        city: doctor.city,
        timeZone: doctor.timeZone,
        slotMinutes: doctor.slotMinutes,
      },
      slot: { start: slot, end: start.add({ minutes: doctor.slotMinutes }).toString() },
      changeHref: profileHref,
      cancelHref: profileHref,
    },
  };
}
