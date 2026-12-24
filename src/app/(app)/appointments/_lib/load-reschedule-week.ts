import 'server-only';
import { Temporal } from 'temporal-polyfill';
import type {
  AppointmentListItem,
  RescheduleParams,
  RescheduleWeek,
} from '@/features/appointments';
import { listDoctorWeek } from '@/features/availability/server';
import { getDateRange } from '@/features/doctors';
import { resolvePickerWeek } from '@/shared/lib/picker-week';
import { reportServerError } from '@/shared/monitoring/report-server-error';

/**
 * The free times the reschedule sheet shows: the week in the URL, else the week of the
 * appointment's current time. Null when the URL names no appointment that can still be moved.
 */
export async function loadRescheduleWeek({
  params,
  upcoming,
}: {
  params: RescheduleParams;
  upcoming: readonly AppointmentListItem[];
}): Promise<RescheduleWeek | null> {
  const item = upcoming.find((candidate) => candidate.id === params.reschedule);
  if (!item?.canChange) return null;
  const { timeZone } = item.doctor;
  const now = Temporal.Now.instant();
  const range = getDateRange(now, timeZone);
  const week = resolvePickerWeek({
    params,
    timeZone,
    today: range.today,
    lastDay: range.lastDay,
    nextFreeDate: item.date,
  });
  const base = { appointmentId: item.id, ...week };
  try {
    const loaded = await listDoctorWeek({
      doctorId: item.doctor.id,
      weekStart: Temporal.PlainDate.from(week.weekStart),
      now,
    });
    return { ...base, days: loaded?.days ?? [], status: 'ready' };
  } catch (error) {
    await reportServerError('Loading the reschedule week failed', error, {
      route: '/appointments',
      role: 'patient',
    });
    return { ...base, days: [], status: 'error' };
  }
}
