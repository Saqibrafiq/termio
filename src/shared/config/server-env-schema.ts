import { z } from 'zod';
import { resolveSiteUrl } from './site-url';

/** Variables that must never reach the client. Read them with `getServerEnvironment()`. */
export const serverEnvironmentSchema = z.object({
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'must be a postgres:// connection string'),
  /** Signs session cookies. Generate with `openssl rand -base64 32`. */
  BETTER_AUTH_SECRET: z.string().min(32, 'must be at least 32 characters'),
  /** Public base url used in auth callbacks; defaults to NEXT_PUBLIC_SITE_URL. */
  BETTER_AUTH_URL: z.url().optional(),
  NEXT_PUBLIC_SITE_URL: z.url().default('http://localhost:3000'),
  /** Bearer token the scheduled jobs send to /api/cron/*. Without it those routes refuse. */
  CRON_SECRET: z.string().min(32, 'must be at least 32 characters').optional(),
  /** Optional. With it (and EMAIL_FROM), emails to real accounts are sent through Resend. */
  RESEND_API_KEY: z.string().startsWith('re_', 'must be a Resend API key (re_…)').optional(),
  /** Sender for real emails, e.g. "Termio <hello@example.com>". */
  EMAIL_FROM: z.string().min(3).optional(),
});

export type ServerEnvironment = z.infer<typeof serverEnvironmentSchema>;

export function parseServerEnvironment(
  source: Record<string, string | undefined>,
): ServerEnvironment {
  const result = serverEnvironmentSchema.safeParse({
    ...source,
    NEXT_PUBLIC_SITE_URL: resolveSiteUrl(source),
  });
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid server environment variables:\n${problems}`);
  }
  return result.data;
}
