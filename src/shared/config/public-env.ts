/**
 * Public values for code in the first load of every page. env.ts validates the same variables
 * when the server starts; importing it here would send Zod (30 KB) to every visitor.
 */
export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || undefined;
