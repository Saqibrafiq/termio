# Baseline: the 2021 version (tag `v1-2021`)

Measured on 2026-12-18 against tag `v1-2021` (commit `96c0aae`). These numbers are the "before" side of the before/after table in the README and case study. Phase 8 repeats the same method on the new app.

## Summary

| Metric                                   | 2021 version                                                                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Stack                                    | Create React App 4 (react-scripts 4.0.3), React 17, Material UI 4, Redux Toolkit, axios, moment                                            |
| Clean install                            | `npm ci` **fails** (lockfile out of sync with `package.json`); `yarn install --frozen-lockfile` works after fixing an invalid package name |
| Install time (yarn, cold cache)          | 106 s                                                                                                                                      |
| Production build time                    | 58 s (needs `NODE_OPTIONS=--openssl-legacy-provider` on Node ≥ 17)                                                                         |
| Build warnings                           | 1 (unused variable in `Footer.tsx`)                                                                                                        |
| JavaScript shipped (gzip -9, all chunks) | **149.1 KiB** (152,692 B); raw 491.4 KiB                                                                                                   |
| Largest chunk (vendor)                   | 137.9 KiB gzip                                                                                                                             |
| Tests                                    | **0** (Jest/Enzyme configured, no test files)                                                                                              |
| Dependencies                             | 24 direct + 5 dev; 1,123 top-level packages in `node_modules`                                                                              |
| Known vulnerabilities (`yarn audit`)     | **288 unique advisories** in 80 packages: 23 critical, 145 high, 92 moderate, 28 low (1,042 counted per dependency path)                   |
| Data source                              | dummyapi.io: the old endpoint now returns **HTTP 404**, so no doctors load                                                                 |
| Known bugs                               | **8** (listed below)                                                                                                                       |

### Lighthouse 12.8.2 (mobile preset: emulated Moto G Power, simulated slow 4G, headless Chrome 158)

| Route           | Performance | Accessibility | Best practices | SEO | LCP   | CLS | TBT    | FCP   |
| --------------- | ----------- | ------------- | -------------- | --- | ----- | --- | ------ | ----- |
| `/`             | 82          | 83            | 96             | 83  | 3.6 s | 0   | 110 ms | 3.5 s |
| `/listing`      | 64          | 82            | 96             | 92  | 5.9 s | 0   | 370 ms | 3.1 s |
| `/doctor/:name` | 74          | 83            | 96             | 83  | 4.3 s | 0   | 250 ms | 3.3 s |
| `/myaccount`    | 77          | 77            | 96             | 92  | 4.0 s | 0   | 250 ms | 3.1 s |

These are single runs, so the Performance score can vary by about ±5 between runs.

### axe-core 4.14.1 (mobile viewport 412×823, after network idle)

| Route           | Rules violated | Affected elements | Critical | Serious | Moderate |
| --------------- | -------------- | ----------------- | -------- | ------- | -------- |
| `/`             | 5              | 8                 | 2        | 1       | 5        |
| `/listing`      | 6              | 6                 | 2        | 1       | 3        |
| `/doctor/:name` | 5              | 8                 | 2        | 1       | 5        |
| `/myaccount`    | 7              | 17                | 2        | 2       | 13       |
| **Total**       |                | **39**            | **8**    | **5**   | **26**   |

Violated rules: `button-name` (critical), `image-alt` (critical), `link-name` (serious), `color-contrast` (serious, `/myaccount`), `landmark-one-main`, `region`, `heading-order` (moderate).

### Caveats

- The doctors API is gone, so every page renders without doctor data. Pages with data would probably show more issues.
- The booking dialog only opens on click, so it isn't covered by Lighthouse or axe. Its problems are in the bug list instead.
- `/doctor/:name` was measured as `/doctor/test`.

---

## Known bugs (verified in the code at `v1-2021`)

| #   | Bug                                                                                                                                                                                                          | Where                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| 1   | Date and time fields are swapped: the "Date" input writes to `time`, and the "Time" input writes to `date`                                                                                                   | `src/components/ui/BookAppointmentForm/BookAppointmentForm.tsx:104-132` |
| 2   | "Book" is a plain button calling `handleSubmit` directly, so the browser's `required` validation never runs. Empty appointments can be booked                                                                | `BookAppointmentForm.tsx:168`                                           |
| 3   | Two inputs have `autoFocus` (Title and Description)                                                                                                                                                          | `BookAppointmentForm.tsx:138`, `:150`                                   |
| 4   | The doctor select's value doesn't match its options: the initial state is `"Dr. <lastName>"`, the options use `<lastName>`, and the value is forced to `currentDoctor.lastName`, so the user can't change it | `BookAppointmentForm.tsx:42`, `:93-96`                                  |
| 5   | Broken `aria-labelledby`: the select uses `labelId='doctor-label'`, but the label's id is `doctor`, so the select has no accessible name                                                                     | `BookAppointmentForm.tsx:84`, `:91`                                     |
| 6   | Appointments live only in Redux memory, so every reload loses them                                                                                                                                           | `src/redux/appointmentSlice.ts:15-30`, `src/redux/store.ts`             |
| 7   | No double-booking protection: `create` pushes any appointment without checking doctor or time overlap                                                                                                        | `src/redux/appointmentSlice.ts:21-23`                                   |
| 8   | A third-party API key (`APP_ID`) is committed to the repository                                                                                                                                              | `src/constants.ts:2`                                                    |

Other problems found during measurement: `npm ci` fails on the stale lockfile; `package.json` has an invalid name (`"Doc Appoinments"`), which yarn rejects; the build needs the legacy OpenSSL flag on modern Node; the app imports `uuid` but only declares `uuidv4`; typos in the UI ("appoinment", "requestedd").

---

## Method (repeat exactly in Phase 8)

Environment used: Windows 11, Node 24.9.0, Chrome 158, Lighthouse 12.8.2, axe-core 4.14.1, yarn 1.22.22. Run everything in a scratch folder, never in the repo.

```bash
# 1. Export the tagged code
git archive v1-2021 | (mkdir v1 && tar -x -C v1) && cd v1

# 2. Install (npm ci fails; use the 2021 yarn lockfile)
sed -i 's/"name": "Doc Appoinments"/"name": "doc-appointments"/' package.json
time npx -y yarn@1.22.22 install --frozen-lockfile --ignore-engines

# 3. Build
time NODE_OPTIONS=--openssl-legacy-provider npx react-scripts build

# 4. JavaScript size (gzip -9 per file, then sum)
for f in build/static/js/*.js; do gzip -9c "$f" | wc -c; done

# 5. Tests, dependencies, audit
find src -name "*.test.*" -o -name "*.spec.*" | wc -l
npx -y yarn@1.22.22 audit --summary          # plus --json to count unique advisories

# 6. Serve and run Lighthouse (mobile is the default preset)
npx -y serve@14 -s build -l 5050 &
for p in / /listing /doctor/test /myaccount; do
  npx -y lighthouse@12 "http://localhost:5050$p" --quiet --output=json \
    --output-path="lh-$(echo $p | tr / _).json" --chrome-flags="--headless=new"
done

# 7. axe (script below, in a separate folder)
npm i puppeteer-core@24 @axe-core/puppeteer@4 axe-core@4
node run-axe.mjs http://localhost:5050
```

For the new app, use the equivalent routes (`/`, `/doctors`, `/doctors/[slug]`, `/appointments`) and count first-load JS from the Next.js build output.

`run-axe.mjs`:

```js
import puppeteer from 'puppeteer-core';
import { AxePuppeteer } from '@axe-core/puppeteer';
import { readFileSync } from 'node:fs';
const axeSource = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const base = process.argv[2];
const routes = { landing: '/', listing: '/listing', doctor: '/doctor/test', account: '/myaccount' };
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
for (const [name, path] of Object.entries(routes)) {
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 823 });
  await page.goto(base + path, { waitUntil: 'networkidle0' });
  const result = await new AxePuppeteer(page, axeSource).analyze();
  console.log(
    name,
    result.violations.map((v) => `${v.id}(${v.impact},${v.nodes.length})`).join(' '),
  );
  await page.close();
}
await browser.close();
```

(`axeSource` is passed in explicitly because `@axe-core/puppeteer` can't resolve `axe-core` when the path contains a space.)
