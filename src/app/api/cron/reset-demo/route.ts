import { revalidateTag } from 'next/cache';
import { Temporal } from 'temporal-polyfill';
import { getServerEnvironment } from '@/shared/config/server-env';
import { getDatabase } from '@/shared/db/client';
import { resetDemoData } from '@/shared/db/reset-demo';
import { isAuthorizedCronRequest } from '@/shared/lib/cron-authorization';

/**
 * The nightly demo reset (see resetDemoData). Called by the scheduled GitHub Actions workflow
 * (`.github/workflows/reset-demo.yml`) with `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request): Promise<Response> {
  const authorization = request.headers.get('authorization');
  if (!isAuthorizedCronRequest(authorization, getServerEnvironment().CRON_SECRET)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { doctorIds, ...summary } = await resetDemoData({
    database: getDatabase(),
    now: Temporal.Now.instant(),
  });
  // Expire the cached profiles at once, so they show the restored hours and free times.
  for (const doctorId of doctorIds) revalidateTag(`doctor:${doctorId}`, { expire: 0 });
  return Response.json(summary);
}
