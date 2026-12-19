import { existsSync } from 'node:fs';

/**
 * Loads `.env.local` and `.env` (in that order, like Next.js) without overriding variables
 * that are already set, for scripts that run outside Next.js.
 */
export function loadEnvironmentFiles(): void {
  for (const file of ['.env.local', '.env']) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

export function loadDatabaseUrl(): string {
  loadEnvironmentFiles();
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env.local first.');
  }
  return url;
}

/** True for databases on this machine (Docker Compose), the only ones the seed may reset. */
export function isLocalDatabase(url: string): boolean {
  const { hostname } = new URL(url);
  return ['localhost', '127.0.0.1', '::1', '[::1]', 'postgres'].includes(hostname);
}
