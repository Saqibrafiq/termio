// Copies the dotLottie WebAssembly renderer into public/vendor so the app serves it itself.
// Without this the player downloads it from a public CDN, which a strict CSP would block.
// Runs before dev, build and Storybook; the copy is not committed (see .gitignore).
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const reactPackageEntry = require.resolve('@lottiefiles/dotlottie-react');
// The package entry lives in dist/, next to the .wasm file.
const webPackageEntry = createRequire(reactPackageEntry).resolve('@lottiefiles/dotlottie-web');
const source = path.join(path.dirname(webPackageEntry), 'dotlottie-player.wasm');
const target = path.join(import.meta.dirname, '..', 'public', 'vendor', 'dotlottie-player.wasm');

mkdirSync(path.dirname(target), { recursive: true });
copyFileSync(source, target);
