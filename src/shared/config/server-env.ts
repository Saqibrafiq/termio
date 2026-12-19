import 'server-only';
import { parseServerEnvironment, type ServerEnvironment } from './server-env-schema';

let cached: ServerEnvironment | undefined;

/** Server-only variables, validated on first use so `next build` works without a database. */
export function getServerEnvironment(): ServerEnvironment {
  cached ??= parseServerEnvironment(process.env);
  return cached;
}
