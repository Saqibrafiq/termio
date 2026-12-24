import 'server-only';
import { parseServerEnvironment, type ServerEnvironment } from './server-env-schema';

let cached: ServerEnvironment | undefined;

/** Server-only variables, validated on first use, so tools that never touch the database run without them. */
export function getServerEnvironment(): ServerEnvironment {
  cached ??= parseServerEnvironment(process.env);
  return cached;
}
