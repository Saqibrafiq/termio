import { z } from 'zod';

const optionalText = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().optional(),
);

/**
 * Variables only `next build` reads (next.config.ts), to upload source maps to Sentry. All
 * three or none: a token without its project would fail late in the build.
 */
export const buildEnvironmentSchema = z
  .object({
    SENTRY_ORG: optionalText,
    SENTRY_PROJECT: optionalText,
    SENTRY_AUTH_TOKEN: optionalText,
  })
  .refine(
    (values) =>
      !values.SENTRY_AUTH_TOKEN || (Boolean(values.SENTRY_ORG) && Boolean(values.SENTRY_PROJECT)),
    { message: 'SENTRY_AUTH_TOKEN also needs SENTRY_ORG and SENTRY_PROJECT' },
  );

export type BuildEnvironment = z.infer<typeof buildEnvironmentSchema>;

export function parseBuildEnvironment(
  source: Record<string, string | undefined>,
): BuildEnvironment {
  const result = buildEnvironmentSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => issue.message).join('\n');
    throw new Error(`Invalid build environment variables:\n${problems}`);
  }
  return result.data;
}
