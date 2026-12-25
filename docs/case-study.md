# Case study: Termio

Rebuilding a take-home project from 2021 into a booking app that cannot double-book.

[Live demo](https://termio-health.vercel.app) · [Code](https://github.com/Saqibrafiq/termio) · [Design in Figma](https://www.figma.com/design/gEU2YCcyEqzd83jXD6AzyW/Termio-%E2%80%94-App-design)

![Doctor search with the next free appointments](images/search-light.webp)

## The problem

Getting a doctor's appointment often means waiting on the phone. An online calendar fixes that only if people can trust it. A free time has to be really free, also when two people want it at the same moment, and also in the week the clocks change.

My 2021 version looked like a booking app, but it kept appointments in the browser's memory, accepted two bookings for the same time, and had no tests. I [measured it](baseline-2021.md) before removing it: 8 known bugs, and 39 elements with accessibility problems.

## The goal

A patient books a real time in under a minute, and a doctor manages their own calendar. Anyone can try both sides without signing up.

Limits I set: fictional data only, usable with a keyboard and a screen reader, and fast on a phone.

## Four decisions that shaped it

### 1. The database prevents double-booking

The obvious way is to check whether a time is free and then save the booking. Two requests can both pass the check before either one saves. Termio leaves the decision to Postgres: an exclusion constraint rejects any appointment that overlaps another one for the same doctor or the same patient.

The app turns that error into something useful. The second patient sees "That time was just booked by someone else" with the closest free times, and keeps what they had typed. A browser test books the same time from two windows at once to prove it.

![Two people book the same time; one is confirmed and the other is offered new times](images/race.gif)

**The trade-off:** the rule is written in SQL and ties the app to Postgres. [ADR 0003](adr/0003-prevent-double-booking-with-exclusion-constraint.md)

### 2. Hours are local, appointments are in UTC

"Mondays from 8:00" means 8:00 on the wall, in summer and in winter. An appointment is one exact moment. Termio stores the two differently and calculates free times with Temporal. The calculation is a function that gets the current time as an input, so tests can place it on the two nights a year when an hour is missing or happens twice. [ADR 0004](adr/0004-utc-ranges-local-rules-and-temporal.md)

### 3. A demo that takes no effort to try

Every visitor gets their own fictional patient with one click. The doctor account is shared, so it needs protection from the last visitor: a nightly job restores its calendar without touching people who are using the demo. [ADR 0007](adr/0007-demo-auth-ephemeral-patients-and-shared-doctor.md)

### 4. New versions prove themselves before going live

Each release is built and tested on its own address: a script books an appointment and signs in as the doctor. Only then do visitors see it. [ADR 0012](adr/0012-build-on-vercel-and-test-before-going-live.md)

## What testing found

Three problems that looked fine on the surface:

- **A button that worked only once.** After closing the booking dialog, "Continue" did nothing. The router keeps a hidden page together with its state, so the dialog stayed closed. I found it while going through the app with only the keyboard, but it affected everyone.
- **Data nobody asked for.** Writing the privacy page meant checking every claim against the database. The sign-in library was storing each visitor's IP address. Nothing used it, so it is gone.
- **An animation that cost too much.** A player for three small animations was a 490 KB download, more than all the JavaScript of the search page. CSS does the same with none. [ADR 0011](adr/0011-css-instead-of-lottie-for-illustrations.md)

## Results

|                                       | 2021     | 2026                    |
| ------------------------------------- | -------- | ----------------------- |
| Automated tests                       | 0        | over 500                |
| Double-booking                        | possible | blocked by the database |
| Lighthouse performance, mobile        | 64–82    | 94–96                   |
| Lighthouse accessibility              | 77–83    | 100                     |
| Elements with accessibility problems  | 39       | 6, none serious         |
| Known vulnerabilities in dependencies | 288      | 0                       |

Not everything improved. The first page loads 175 KB of JavaScript instead of 149 KB. React and Next.js alone take about 127 KB of that, so my first target of 120 KB was not realistic. I replaced it with limits based on measurements, and every pull request is checked against them. [ADR 0010](adr/0010-page-size-budgets-and-prerendered-profiles.md)

## What I would do next

- Test with people who use a screen reader every day. Automated checks and a keyboard pass don't replace that.
- A waiting list that offers cancelled times to other patients.
- German as a second language.
- A connection to the calendar software that practices already use.
