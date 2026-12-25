type EnvironmentSource = Record<string, string | undefined>;

/**
 * The public address of this deployment: NEXT_PUBLIC_SITE_URL when set, else the address Vercel
 * gives it (the site's domain in production, the branch's address in previews). Undefined
 * elsewhere, so the schemas fall back to localhost.
 */
export function resolveSiteUrl(source: EnvironmentSource): string | undefined {
  if (source.NEXT_PUBLIC_SITE_URL) return source.NEXT_PUBLIC_SITE_URL;
  const host =
    source.VERCEL_ENV === 'production'
      ? source.VERCEL_PROJECT_PRODUCTION_URL
      : source.VERCEL_BRANCH_URL || source.VERCEL_URL;
  return host ? `https://${host}` : undefined;
}
