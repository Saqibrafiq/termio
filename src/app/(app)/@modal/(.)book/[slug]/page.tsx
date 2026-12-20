import { Suspense } from 'react';
import { BookingDialog } from '@/features/booking';
import { loadBooking } from '../../../book/[slug]/_lib/load-booking';

async function Booking(props: PageProps<'/book/[slug]'>) {
  const booking = await loadBooking(props);
  return (
    <BookingDialog
      {...(booking ?? {
        notice: {
          title: 'Doctor not found',
          message: 'This doctor may have left the demo.',
          action: { href: '/doctors', label: 'Find a doctor' },
        },
      })}
    />
  );
}

/** `/book/[slug]` opened from the profile: the booking form as a modal over the page. */
export default function BookModal(props: PageProps<'/book/[slug]'>) {
  return (
    <Suspense fallback={null}>
      <Booking {...props} />
    </Suspense>
  );
}
