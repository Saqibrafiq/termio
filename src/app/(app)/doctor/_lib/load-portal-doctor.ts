import 'server-only';
import { notFound } from 'next/navigation';
import { Temporal } from 'temporal-polyfill';
import { requireRole } from '@/features/auth/server';
import { getDoctorForUser } from '@/features/schedule/server';

/** The signed-in doctor, their practice profile and the moment the page renders. */
export async function loadPortalDoctor() {
  const user = await requireRole('doctor');
  const doctor = await getDoctorForUser(user.id);
  if (!doctor) notFound();
  const now = Temporal.Now.instant();
  const local = now.toZonedDateTimeISO(doctor.timeZone);
  return {
    user,
    doctor,
    now,
    today: local.toPlainDate().toString(),
    nowMinute: local.hour * 60 + local.minute,
    nowTime: local.toPlainTime().toString({ smallestUnit: 'minute' }),
    localHour: local.hour,
  };
}
