# Design inventory

Screenshots of the finished Termio screens, exported from Figma at 2x. They are the visual source of truth (PLAN.md §16). File names are kept as exported. Desktop frames are 1440 px wide; mobile frames are 390 px wide.

Figma file: https://www.figma.com/design/gEU2YCcyEqzd83jXD6AzyW/Termio-%E2%80%94-App-design (Starter plan, so Figma MCP calls are rate-limited; use these screenshots instead).

## Screens

| File | Screen | State | Viewport | Theme | Route (PLAN.md) |
|---|---|---|---|---|---|
| `Landing · Desktop 1440.png` | Landing | Default | Desktop | Light | `/` |
| `Landing · Mobile 390.png` | Landing | Default | Mobile | Light | `/` |
| `Login · Desktop 1440.png` | Demo login | Default (patient card highlighted) | Desktop | Light | `/login` |
| `Login · Mobile 390.png` | Demo login | Default | Mobile | Light | `/login` |
| `Doctor search · Desktop 1440.png` | Doctor search | Results, 12 of 36, "Insurance: Statutory" filter, demo banner | Desktop | Light | `/doctors` |
| `Doctor search · Dark.png` | Doctor search | Results | Desktop | Dark | `/doctors` |
| `Doctor search · Mobile 390.png` | Doctor search | Results, bottom tab bar | Mobile | Light | `/doctors` |
| `Doctor search · Filters sheet · Mobile.png` | Doctor search | Filters bottom sheet | Mobile | Light | `/doctors` |
| `Doctor profile · Desktop 1440.png` | Doctor profile | Slot selected (Tue 12 Jan, 10:20), booking panel | Desktop | Light | `/doctors/[slug]` |
| `Doctor profile · Dark.png` | Doctor profile | Slot selected | Desktop | Dark | `/doctors/[slug]` |
| `Doctor profile · Mobile 390.png` | Doctor profile | Slot selected | Mobile | Light | `/doctors/[slug]` |
| `Booking dialog · Default.png` | Booking dialog | Empty form | Desktop | Light | `@modal/(.)book/[slug]` |
| `Booking dialog · Validation error.png` | Booking dialog | Error summary (2 problems), field errors | Desktop | Light | `@modal/(.)book/[slug]` |
| `Booking dialog · Slot just taken.png` | Booking dialog | "Pick another time", 3 alternatives | Desktop | Light | `@modal/(.)book/[slug]` |
| `Booking dialog · Success.png` | Booking dialog | "You're booked", add to calendar | Desktop | Light | `@modal/(.)book/[slug]` |
| `Booking sheet · Default · Mobile.png` | Booking bottom sheet | Empty form | Mobile | Light | `@modal/(.)book/[slug]` |
| `Booking sheet · Validation error · Mobile.png` | Booking bottom sheet | Errors | Mobile | Light | `@modal/(.)book/[slug]` |
| `Booking sheet · Slot just taken · Mobile.png` | Booking bottom sheet | Slot taken | Mobile | Light | `@modal/(.)book/[slug]` |
| `Booking sheet · Success · Mobile.png` | Booking bottom sheet | Success | Mobile | Light | `@modal/(.)book/[slug]` |
| `My appointments · Upcoming.png` | My appointments | Upcoming, includes the under-24h locked card | Desktop | Light | `/appointments` |
| `My appointments · Dark.png` | My appointments | Upcoming | Desktop | Dark | `/appointments` |
| `My appointments · Mobile 390.png` | My appointments | Upcoming, under-24h card | Mobile | Light | `/appointments` |
| `My appointments · Empty.png` | My appointments | No upcoming appointments | Desktop | Light | `/appointments` |
| `My appointments · Empty · Mobile.png` | My appointments | Empty | Mobile | Light | `/appointments` |
| `My appointments · Cancel dialog.png` | My appointments | Cancel confirmation dialog | Desktop | Light | `/appointments` |
| `My appointments · Cancel sheet · Mobile.png` | My appointments | Cancel confirmation sheet | Mobile | Light | `/appointments` |
| `My appointments · Reschedule sheet.png` | My appointments | Reschedule side sheet with slot picker | Desktop | Light | `/appointments` |
| `My appointments · Reschedule · Mobile.png` | My appointments | Reschedule bottom sheet | Mobile | Light | `/appointments` |
| `My appointments · Success toast.png` | My appointments | "Appointment moved… Undo" toast | Desktop | Light | `/appointments` |
| `My appointments · Toast · Mobile.png` | My appointments | Toast | Mobile | Light | `/appointments` |
| `Doctor portal · Today.png` | Doctor portal | Today timeline, next patient, week stats | Desktop | Light | `/doctor` |
| `Doctor portal · Today · Dark.png` | Doctor portal | Today | Desktop | Dark | `/doctor` |
| `Doctor portal · Today · Mobile 390.png` | Doctor portal | Today | Mobile | Light | `/doctor` |
| `Doctor portal · Week.png` | Doctor portal | Week grid (breaks, closed days, "now" line) | Desktop | Light | `/doctor` |
| `Doctor portal · Week (mobile agenda).png` | Doctor portal | Week as agenda list | Mobile | Light | `/doctor` |
| `Doctor portal · Appointment sheet.png` | Doctor portal | Appointment side sheet, cancel with reason | Desktop | Light | `/doctor` |
| `Doctor portal · Appointment sheet · Mobile.png` | Doctor portal | Appointment bottom sheet, cancel with reason | Mobile | Light | `/doctor` |
| `Doctor portal · Availability.png` | Availability editor | Weekly hours, slot length, time off with date picker, impact warning, unsaved-changes bar | Desktop | Light | `/doctor/availability` |
| `Doctor portal · Availability · Mobile 390.png` | Availability editor | Same, mobile | Mobile | Light | `/doctor/availability` |
| `404 · Desktop 1440.png` | Not found | Default | Desktop | Light | `not-found.tsx` |
| `404 · Mobile 390.png` | Not found | Default | Mobile | Light | `not-found.tsx` |
| `Error · Desktop 1440.png` | Error page | "Something went wrong", try again, reference id | Desktop | Light | `error.tsx` |
| `Error · Mobile 390.png` | Error page | Default | Mobile | Light | `error.tsx` |

## Components

| File | Component | States shown |
|---|---|---|
| `Button.png` | Button | Primary, secondary, ghost, danger × default, hover, pressed, focus, disabled, loading, small, large |
| `Icon button.png` | Icon button | Outline, disabled, ghost, ghost disabled |
| `Input.png` | Input (search) | Default, hover, focus, error, disabled |
| `Select.png` | Select | Default, hover, focus, error, disabled |
| `Textarea.png` | Textarea with hint and counter | Empty, focus, filled, error (over limit) |
| `Checkbox.png` | Checkbox | Unchecked, checked, focus, disabled |
| `Switch.png` | Switch | Off, on |
| `Segmented control.png` | Segmented control (sort) | "Next available" selected |
| `Tab.png` | Tab with count | Selected, unselected |
| `Filter pill.png` | Filter pill (dropdown) | Default, active |
| `Specialty chip.png` | Specialty chip | Default, selected |
| `Language tag.png` | Language tag ("DE") | Default |
| `Badge.png` | Badge | Neutral, brand, warning, danger |
| `Avatar.png` | Avatar (initials) | Small, medium, large (serif) |
| `Alert.png` | Alert | Danger, warning, success, info |
| `Toast.png` | Toast with Undo | Success, info |
| `Dialog.png` | Dialog | Title, content, Cancel / Confirm |
| `Side sheet.png` | Side sheet | Title, content, Cancel / Save |
| `Skeleton.png` | Skeleton shapes | Line, circle, block |
| `Time chip.png` | Time chip | Default, hover, focus, selected, unavailable, empty; compact size |
| `Day pill.png` | Day pill | Default (with dot), selected, disabled, focus |
| `Slot picker.png` | Slot picker | Week strip + time chips, 10:20 selected |
| `Doctor card.png` | Doctor card | Default, hover/selected |
| `Doctor card · Loading.png` | Doctor card skeleton | Loading |
| `Appointment card.png` | Appointment card | Upcoming, under 24h, past, cancelled |
| `Search bar.png` | Search bar (What / Where / When + Search) | Default |
| `Demo banner.png` | Demo banner | Default, dismissible |
| `Empty state.png` | Empty state | "No upcoming appointments" |
| `Error state.png` | Inline error state | "Couldn't load doctors", Try again |
| `Icons.png` | Icon set (Lucide-style, one stroke) | — |

## Not in the screenshots yet

Screens and states from PLAN.md §6 that have no screenshot. Build these by following the patterns above.

- **Foundations:** no colour, typography, spacing or motion page. Tokens were read from the component screenshots (see the token table in `docs/progress.md`).
- **Dark theme:** landing, login, booking dialog and sheets, empty states, doctor portal week and availability, 404, error, and all mobile screens.
- **Doctor search:** empty result ("No doctors match these filters") and the page-level loading state (only the card skeleton exists).
- **Doctor profile:** week with no free slots, slot-picker loading and error states.
- **My appointments:** "Past" and "Cancelled" tab contents (cards exist in `Appointment card.png`), reschedule conflict ("this appointment changed meanwhile").
- **Doctor portal:** "Patients" page (in the sidebar, but not in PLAN.md), availability validation errors (overlap, end before start).
- **Global:** user menu open, theme toggle states, skip link, ⌘K palette (stretch), `/demo/outbox`.
- **Illustrations:** no frames for the Lottie animations in PLAN.md §7.1.
