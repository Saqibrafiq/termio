import { Temporal } from 'temporal-polyfill';
import { sendDueReminders } from '@/features/notifications/server';
import { getServerEnvironment } from '@/shared/config/server-env';
import { isAuthorizedCronRequest } from '@/shared/lib/cron-authorization';

/**
 * Sends the due reminder emails. Called hourly by the scheduled GitHub Actions workflow
 * (`.github/workflows/reminders.yml`) with `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request): Promise<Response> {
  const authorization = request.headers.get('authorization');
  if (!isAuthorizedCronRequest(authorization, getServerEnvironment().CRON_SECRET)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const run = await sendDueReminders(Temporal.Now.instant());
  return Response.json(run, { status: run.failed > 0 ? 500 : 200 });
}
