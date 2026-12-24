// Fails when a page's first-load JavaScript is over its limit. Run after `pnpm build`.
// Counts what the browser must download before the page is interactive: every script in the
// prerendered HTML, gzipped. Limits are the measured size plus about 5% (ADR 0010).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMITS_IN_KB = {
  '/': { file: 'index.html', limit: 183 },
  '/doctors': { file: 'doctors.html', limit: 229 },
  '/doctors/[slug]': { file: 'doctors/lena-hoffmann.html', limit: 246 },
};

const buildDirectory = path.join(import.meta.dirname, '..', '.next');

function getScriptPaths(html) {
  const tags = html.match(/<script\b[^>]*>/gi) ?? [];
  const sources = tags
    // Only browsers without module support load these polyfills.
    .filter((tag) => !/\bnomodule\b/i.test(tag))
    .map((tag) => /\bsrc="([^"?]+)/.exec(tag)?.[1])
    .filter((source) => source?.startsWith('/_next/'));
  return [...new Set(sources)];
}

let hasFailed = false;
for (const [page, { file, limit }] of Object.entries(LIMITS_IN_KB)) {
  const htmlPath = path.join(buildDirectory, 'server', 'app', file);
  if (!existsSync(htmlPath)) {
    console.error(
      `${page}: ${file} is missing. Run \`pnpm build\` with the seeded database first.`,
    );
    hasFailed = true;
    continue;
  }
  const scripts = getScriptPaths(readFileSync(htmlPath, 'utf8'));
  const bytes = scripts.reduce((total, source) => {
    const script = readFileSync(path.join(buildDirectory, source.replace('/_next/', '')));
    return total + gzipSync(script).length;
  }, 0);
  const size = bytes / 1024;
  // No scripts at all means the HTML format changed, not that the page got lighter.
  const isOk = scripts.length > 0 && size <= limit;
  if (!isOk) hasFailed = true;
  process.stdout.write(
    `${isOk ? 'ok  ' : 'FAIL'} ${page}: ${size.toFixed(1)} KB of ${limit} KB (${scripts.length} scripts)\n`,
  );
}
process.exitCode = hasFailed ? 1 : 0;
