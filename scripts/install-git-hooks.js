#!/usr/bin/env node
// Installs the git hooks after `pnpm install`. Skips where there is no git repository, such as
// a Vercel build of uploaded files, because `lefthook install` fails there.
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (existsSync('.git')) execSync('lefthook install', { stdio: 'inherit' });
