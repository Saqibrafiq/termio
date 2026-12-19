import { execSync } from 'node:child_process';
import { e2eDatabaseUrl } from '../playwright.config';

/** Applies migrations and loads the demo data into the test database before the run. */
export default function globalSetup() {
  execSync('pnpm db:migrate && pnpm db:seed', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: e2eDatabaseUrl },
  });
}
