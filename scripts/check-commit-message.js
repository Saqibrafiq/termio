#!/usr/bin/env node
// Rejects AI attribution in commit messages and PR bodies (CONTRIBUTING.md "Authorship").
// Usage: node scripts/check-commit-message.js <file>   (or pipe text on stdin)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const AI_NAMES = String.raw`claude|anthropic|copilot|chatgpt|openai|gpt-?\d|gemini|cursor|codeium|devin|ai assistant`;

const forbiddenPatterns = [
  new RegExp(String.raw`^\s*co-authored-by:.*\b(${AI_NAMES})\b`, 'im'),
  new RegExp(String.raw`^\s*co-authored-by:.*noreply@anthropic\.com`, 'im'),
  new RegExp(String.raw`generated (with|by)\s+\[?(${AI_NAMES})`, 'im'),
  /🤖/u,
];

export function findAttribution(message) {
  const withoutComments = message
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n');
  return withoutComments
    .split('\n')
    .filter((line) => forbiddenPatterns.some((pattern) => pattern.test(line)));
}

const isDirectRun =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const file = process.argv[2];
  const message = file ? readFileSync(file, 'utf8') : readFileSync(0, 'utf8');
  const matches = findAttribution(message);
  if (matches.length > 0) {
    console.error(
      '✖ AI attribution is not allowed in commit messages or PR bodies (see CONTRIBUTING.md):',
    );
    for (const match of matches) console.error(`    ${match.trim()}`);
    process.exit(1);
  }
}
