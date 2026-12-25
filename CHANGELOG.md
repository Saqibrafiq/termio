# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- Screen readers no longer run words together in links, buttons and cards ("Changetime", "08:00Miriam Roth"), found by testing with NVDA. A new end-to-end test checks for it.

## [2.0.0] - 2026-12-25

A complete rewrite of the 2021 project, live at <https://termio-health.vercel.app>.

### Added

- Next.js 16 app with strict TypeScript, Tailwind CSS 4 and the React Compiler.
- Lint (Oxlint and import-boundary rules), Prettier, git hooks that check commit messages, and unit and end-to-end test setup.
- CI on every pull request: type check, lint, unit tests, build, end-to-end tests with accessibility checks, commit checks, CodeQL and dependency review.
- Contributor docs, security policy, issue and pull request templates, and architecture decision records 0001, 0002 and 0006.
- Design tokens for light and dark themes (colours, type scale, radii, shadows, motion durations) with an automated contrast test.
- Instrument Serif and Manrope fonts.
- Design-system components: Button, Icon button, Badge, Avatar, Alert, Card and Skeleton, with Storybook stories for every state.
- Form components: Input, Select, Textarea with character counter, Checkbox, Switch, Segmented control and Tabs.
- Dialog, Sheet (side sheet on larger screens, swipeable bottom sheet on phones) and Toast components.
- Light and dark themes that follow the system or a remembered choice, with no flash on load, and a theme toggle.
- Skip link, a designed 404 page and error pages with a retry button and an error reference.
- Motion foundation: motion tokens shared by CSS and Motion, reduced-motion support, and a selected-pill that slides between tabs and between segmented-control options.
- Lighthouse CI on the landing page with budgets (performance 95+, accessibility 100, LCP, CLS, TBT).
- Postgres database (Docker Compose for local development) with Drizzle schema and migrations for doctors, specialties, weekly availability, time off, appointments and a demo email outbox.
- Double-booking is blocked by the database: exclusion constraints reject overlapping booked appointments for the same doctor or the same patient.
- Deterministic demo seed: 36 fictional doctors across Erlangen, Nuremberg and Munich, and a filled two-week calendar for the demo doctor.
- Integration tests against a real Postgres, run in CI, including two simultaneous bookings of the same slot.
- Architecture decision records 0003 (exclusion constraint) and 0004 (UTC ranges and Temporal).
- Demo login without passwords: "Continue as patient" creates your own fictional patient, "Continue as doctor" opens the shared demo doctor, Dr. Lena Hoffmann.
- Sign out, and role checks that send each role to its own pages.
- Architecture decision record 0007 (demo authentication).
- Slot engine: free, bookable times from each doctor's weekly hours, time off and bookings, correct across daylight-saving changes, with the booking rules (2-hour lead time, 60-day horizon, 24-hour change window, 3 upcoming appointments) in one place.
- App header on a green hero: main navigation that follows the signed-in role, theme toggle and an account menu with sign out; on phones, a bottom tab bar and an account sheet.
- Menu component with a Storybook story.
- Doctor search: every doctor with their next free day and first times, specialty chips, sort by next available or family name, "Load more", a loading skeleton, an empty state that offers to remove filters, and a result count for screen readers. The search lives in the URL, so it can be shared and the back button restores it.
- Search filters: a hero search bar (what, where, when), filter menus for language, insurance, city and date, an "Available this week" switch and Reset; on phones, one filters sheet that applies all choices together.
- Search hero: how many appointments are free this week (or next week, once this one is fully booked), the three soonest free appointments, and the booking promises. Result cards fade in one after another on the first load, and visitors who are not signed in see a footer linking to the code.
- Doctor profile: the doctor’s details, about, practice with a drawn map and directions, languages, insurance and opening hours (with "Open now"), and a booking card with the week strip and time chips. Booked times show as taken, the choice lives in the URL (search-card times open it preselected). "Back to results" returns to the last search with its filters.
- Booking on the server: a patient can book a free time; the server checks the time is one the doctor offers, the 2-hour lead time, the 60-day horizon and the limit of 3 upcoming appointments. When someone else got the time first, the answer comes with the next 3 free times. Architecture decision record 0005 (Server Actions with typed results).
- Booking screens: "Continue" on a doctor profile opens "Confirm your appointment" as a dialog (a bottom sheet on phones); a direct link or refresh shows it as a page. The form has an optional reason (140 characters, no health information) and the cancellation policy, with an error summary that takes focus. When the time was just taken, "Pick another time" offers the 3 closest free times in one click and keeps what you entered. Success shows "You’re booked." with the date, time, doctor, address and the free-cancellation deadline.
- Signing in from a booking (or any page that needs it) brings you back there with your chosen time.
- Add to calendar: the booking confirmation downloads the appointment as an iCalendar (.ics) file in UTC with a reminder an hour before, for Google Calendar, Apple Calendar and Outlook. Only the patient and the doctor can download it.
- My appointments: Upcoming, Past and Cancelled tabs (kept in the URL), a summary of the next visit, a calendar download on every upcoming appointment, and tips on the cancellation rules. Past visits offer "Book again", cancelled ones "Find a new time".
- Cancel an appointment from the list after a confirmation: the card disappears at once, and comes back with an error message if cancelling fails. Within 24 hours of the start, cancelling is locked and the practice's phone number is shown instead.
- Reschedule an appointment from the list: a sheet with the same doctor's free times moves it in one step, with Undo in the confirmation toast. If the time was taken meanwhile, the sheet reopens with the closest free times; if the appointment changed in another tab, the latest version is loaded instead of overwriting it.
- Emails about appointments: a confirmation after booking, a notice when an appointment moves or is cancelled, and a reminder about 24 hours before. In the demo they go to a new Demo outbox page (in the account menu), which shows each email as the patient would see it. With a Resend key, real accounts get them by email.
- Hourly reminder job: a secret-protected route, called by a scheduled GitHub Actions workflow.
- Doctor portal with its own sidebar (phones keep the tab bar): Today shows a greeting, visits done, the next patient, the day on an hour grid with the lunch break and a now line, free slots left, cancellations and bookings this week, and the rest of the day. Arrows move to other days.
- Week view: seven columns with breaks, closed hours and time off hatched, and an agenda list on smaller screens. Arrows move between weeks.
- Appointment details in a side sheet (patient, time, reason, when it was booked, earlier visits). The doctor can cancel with a reason and an optional message; the patient gets a "cancelled by the practice" email.
- Availability editor for doctors: turn days on and off, set several time ranges per day (end after start, no overlaps, explained inline and in an error summary), choose 15, 20 or 30-minute appointments, and add or remove time off with a calendar. Booked appointments inside new time off are listed and never cancelled automatically. Everything is saved together from an unsaved-changes bar that says how many free times the change adds or removes, and the public profile shows the new free times at once. New hours apply from today, so past days keep the hours they had.
- Security headers on every page: a Content Security Policy that keeps scripts, styles, images, connections and frames on this site and forbids framing, plus nosniff, referrer, permissions, frame, opener and HSTS headers. Every end-to-end test fails on a CSP violation. Architecture decision record 0009 explains why the policy uses no nonces.
- Rate limits: 10 demo sign-ins per visitor per 10 minutes and 10 booking attempts per patient per 10 minutes, counted in Postgres. Visitor addresses are stored only as a keyed hash. Over the limit, the login page and the booking form say how long to wait.
- Nightly demo reset (02:00 UTC, GitHub Actions, protected by CRON_SECRET): deletes demo patients older than 24 hours with their appointments, puts Dr. Hoffmann's hours, appointment length, time off and calendar back without touching current visitors' bookings, moves the other doctors' time off forward, and deletes old rate-limit windows, outbox emails and expired sessions. Doctor profiles refresh at once.
- Error reporting to Sentry, off unless `NEXT_PUBLIC_SENTRY_DSN` is set. Reports carry the error, the route pattern and the role, and nothing about the person: no names, addresses, cookies, form input or query strings. The browser part loads after the page is ready.
- Real-user Core Web Vitals through Vercel Speed Insights, on Vercel deployments only and without query strings.
- Doctor profiles have their own description for search engines and link previews.
- CI checks the first-load JavaScript of the landing page, the search and the doctor profile against limits, and Lighthouse now covers all three (architecture decision record 0010).
- Landing page: a hero with "Try as patient" and "Try as doctor", which start the demo in one click, a preview of the slot picker, how booking works in three steps, and how the app is built.
- Opening a doctor from the search moves their avatar and name from the card into the profile header. It does not run with reduced motion.
- Small one-time animations: the check mark when a booking is confirmed, the calendar when there are no upcoming appointments, and the digits on the 404 page. They stay still with reduced motion.
- Accessibility notes in `docs/accessibility.md`: what was tested and how, and the known limits. Booking and cancelling as a patient, and adding and removing time off as a doctor, now have end-to-end tests that use only the keyboard.
- Automatic releases to Vercel: once CI has passed on `main`, the new version is built, tested on its own address, and only then goes live. If the live site fails the same test, the previous version comes back. Pull requests get a preview with their own copy of the database. Setup guide in `docs/deployment.md`, architecture decision record 0012.
- Privacy page: what the demo stores, why, for how long, and which companies run it. An Impressum with the operator's address, which comes from the deployment's settings, not from the public repository. Both are linked in the footer and on the login page, and the privacy page also in the account menu.
- Case study in `docs/case-study.md`, linked on the landing page and in the footer, and a new README with screenshots, an animation of two people booking the same time, and a before/after table.

### Changed

- The design screenshots and agent instruction files are no longer published; conventions moved to CONTRIBUTING.md.
- The green hero (search, login and header) now matches the design in both themes: a lighter top, a wider green glow and softer glows in dark mode.
- Choosing a date in the search is now a month calendar with quick choices (Any date, Today, Tomorrow, and This week in the hero) instead of a list of dates, in the hero search, the Date filter and the phone filters sheet. Any day up to the 60-day booking horizon can be picked, also with the keyboard.
- The phone bottom sheet can be swiped down to close again, and the loading results no longer trip an accessibility check.
- The doctor search loads about 100 KB (a third) less JavaScript: menus, calendars, sheets and toasts load when they are first used.
- Doctor profiles are prerendered, so the page shows its main content at once while the free times load.

### Fixed

- Sign-in sessions no longer store the visitor's IP address and browser, which the login library saved by default. Addresses already stored are removed.
- "Continue" on a doctor profile opens the booking dialog again after it was closed. Before, the second try changed the address but showed nothing.
- Keyboard focus is no longer lost when the control in use disappears: resetting or clearing filters, loading the last doctors, removing hours or time off, saving or discarding availability, and cancelling as a doctor.
- On phones, the tab bar and the unsaved-changes bar no longer cover the focused control, and focused specialties scroll fully into view.
- The time off calendar opens on the chosen day or today, so the arrow keys work at once. Screen readers hear unsaved changes, time off errors and how many doctors are shown.
- Links in the phone account sheet are announced as links, not as buttons.
- Selected days, times, tabs and switches stay recognizable in Windows high-contrast mode, and small text links are easier to tap.
- The availability page no longer runs off the screen: weekly hours fit their card from 320px phones to wide screens, the two-column layout starts at 1280px, and the time off dates stack when there is no room for both.
- On the narrowest phones the booking day strip shows one-letter weekdays instead of letting the names run together.
- A new end-to-end check loads every screen at five widths from 320px to 1280px and fails if any page scrolls sideways.

### Removed

- The 2021 Create React App version. It remains available at tag `v1-2021`.
