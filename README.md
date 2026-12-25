<div align="center">

# Termio

**Book a doctor in under a minute, with real availability and no double-booking.**

[![Live demo](https://img.shields.io/badge/Live_demo-termio--health.vercel.app-11755a)](https://termio-health.vercel.app)
[![CI](https://github.com/Saqibrafiq/termio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Saqibrafiq/termio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

[**Try it live**](https://termio-health.vercel.app) · [Case study](docs/case-study.md) · [Design in Figma](https://www.figma.com/design/gEU2YCcyEqzd83jXD6AzyW/Termio-%E2%80%94-App-design) · [Architecture decisions](docs/adr) · [Changelog](CHANGELOG.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/search-dark.webp">
  <img src="docs/images/search-light.webp" alt="Doctor search with a search bar, specialty filters and the next free appointments" width="900">
</picture>

</div>

Termio is a doctor-booking app with two sides. Patients find a doctor, pick a free time, and reschedule or cancel it. Doctors see their schedule and manage their hours and time off. I built it as a full rewrite of a [take-home project from 2021](#before-and-after).

**Try it without signing up:** open the [live demo](https://termio-health.vercel.app) and choose **Try as patient** or **Try as doctor**. All doctors and patients are fictional, and the demo resets every night.

## Two people, one appointment

What happens when two patients book the same time at the same moment? The database accepts exactly one. The other patient sees the closest free times and can book one with a click.

<div align="center">
  <img src="docs/images/race.gif" alt="Two browser windows book the same time at once. One is confirmed; the other is told the time was just taken and offered three other times." width="900">
</div>

This is a Postgres [exclusion constraint](docs/adr/0003-prevent-double-booking-with-exclusion-constraint.md), so it holds even if the app has a bug:

```sql
ALTER TABLE appointments
  ADD CONSTRAINT appointments_no_doctor_overlap
  EXCLUDE USING gist (doctor_id WITH =, period WITH &&)
  WHERE (status = 'booked');
```

## Highlights

- **Correct times, also when the clocks change.** Doctors set hours in local time, appointments are stored in UTC, and free times are calculated with Temporal. Unit tests cover both daylight-saving changes. ([ADR 0004](docs/adr/0004-utc-ranges-local-rules-and-temporal.md))
- **Searches you can share.** Filters live in the URL, so links and the back button work. Results stream in from React Server Components.
- **Actions that feel instant.** Cancelling and rescheduling update the list at once, and undo themselves if the server says no.
- **Made for keyboards and screen readers.** Automated accessibility checks run on every pull request, and the main journeys are tested using only the keyboard. The [accessibility notes](docs/accessibility.md) also list what is still open.
- **Careful releases.** Each version is tested on its own address before visitors see it, and rolled back if the live site then fails. ([ADR 0012](docs/adr/0012-build-on-vercel-and-test-before-going-live.md))

## Screenshots

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/profile-dark.webp">
        <img src="docs/images/profile-light.webp" alt="Doctor profile with a week of days and the free times of the chosen day">
      </picture>
      <p align="center"><b>Patient:</b> pick a day and a time</p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/week-dark.webp">
        <img src="docs/images/week-light.webp" alt="The doctor's week as a calendar with appointments, breaks and closed hours">
      </picture>
      <p align="center"><b>Doctor:</b> the week at a glance</p>
    </td>
  </tr>
</table>

<div align="center">
  <img src="docs/images/phones.webp" alt="Three phone screens: the doctor search, the booking form as a bottom sheet, and the doctor's week in dark mode" width="760">
</div>

## Before and after

In 2021 I built the first version with Create React App. The rewrite was measured with the [same method](docs/baseline-2021.md) in December 2026.

|                                            | 2021                                | Now                     |
| ------------------------------------------ | ----------------------------------- | ----------------------- |
| Automated tests                            | 0                                   | over 500                |
| Double-booking                             | possible                            | blocked by the database |
| Known bugs at the time of measuring        | 8                                   | all 8 fixed             |
| Known vulnerabilities in dependencies      | 288                                 | 0                       |
| Lighthouse performance, mobile             | 64–82                               | 94–96                   |
| Lighthouse accessibility                   | 77–83                               | 100                     |
| Elements with accessibility problems (axe) | 39, of which 13 serious or critical | 6, none serious         |
| JavaScript for the first page (gzip)       | 149 KB                              | 175 KB                  |

The new version ships slightly more JavaScript, but most pages arrive as finished HTML, so they appear sooner. The size is [checked on every pull request](docs/adr/0010-page-size-budgets-and-prerendered-profiles.md).

<sub>Lighthouse 12.8.2, one run per page: the 2021 app on a local server, the new one on the live site. The new scores cover the landing page, search and doctor profile.</sub>

## Architecture

```mermaid
flowchart LR
  visitor([Patient or doctor]) --> app

  subgraph next [Next.js on Vercel]
    app["app/<br/>routes and layouts"] --> features
    features["features/<br/>doctors, booking, schedule, …"] --> shared["shared/<br/>UI, database, policies"]
  end

  shared --> postgres[("Postgres on Neon<br/>exclusion constraints")]
  jobs["GitHub Actions<br/>reminders, nightly reset"] --> app
```

Code depends in one direction only: `app` → `features` → `shared`. Features never import each other, and [lint enforces it](docs/adr/0006-feature-folders-with-enforced-import-boundaries.md). Every write is a Server Action that validates the input, checks the session, role and ownership, and returns a [typed result](docs/adr/0005-server-actions-with-typed-results.md).

| Area      | Tools                                                             |
| --------- | ----------------------------------------------------------------- |
| App       | Next.js 16, React 19 with the React Compiler, TypeScript (strict) |
| Interface | Tailwind CSS 4, Base UI, Motion, Storybook                        |
| Data      | Postgres, Drizzle ORM, Zod, Temporal                              |
| Sign-in   | Better Auth                                                       |
| Tests     | Vitest, Playwright, axe, Lighthouse CI                            |
| Hosting   | Vercel, Neon, GitHub Actions                                      |

## Run it locally

You need Node 24, pnpm 10 and Docker.

```bash
git clone https://github.com/Saqibrafiq/termio.git
cd termio
pnpm install
cp .env.example .env.local   # then set BETTER_AUTH_SECRET: openssl rand -base64 32
docker compose up -d         # Postgres
pnpm db:setup                # tables and demo data
pnpm dev                     # http://localhost:3000
```

## Tests

```bash
pnpm test            # unit tests
pnpm test:int        # integration tests against Postgres
pnpm build && pnpm test:e2e   # browser tests on desktop and phone sizes
pnpm storybook       # every component in every state
```

CI runs all of them on every pull request, together with type checks, lint, page-size limits, Lighthouse and security scans.

## Documentation

| Document                                   | What it covers                                         |
| ------------------------------------------ | ------------------------------------------------------ |
| [Case study](docs/case-study.md)           | The problem, four decisions, and what testing found    |
| [Privacy](docs/privacy.md)                 | What the app stores, where, and for how long           |
| [Architecture decisions](docs/adr)         | Twelve decisions, with the alternatives and trade-offs |
| [Accessibility](docs/accessibility.md)     | What was tested, how, and the known limits             |
| [Deployment](docs/deployment.md)           | How a release works and how to set it up               |
| [The 2021 baseline](docs/baseline-2021.md) | The measurements and bugs of the first version         |
| [Contributing](CONTRIBUTING.md)            | Setup, conventions and checks                          |

## About

Designed and built by [Saqib Rafiq](https://github.com/Saqibrafiq), from the [Figma design](https://www.figma.com/design/gEU2YCcyEqzd83jXD6AzyW/Termio-%E2%80%94-App-design) to the release pipeline.

Termio is a portfolio project, not a medical product. Please don't enter real health information in the demo. Released under the [MIT License](LICENSE).
