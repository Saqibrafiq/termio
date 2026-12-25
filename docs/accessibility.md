# Accessibility

Termio aims for WCAG 2.2 level AA. This page says what was tested, how, and what is still open. It is a self-check by the developer, not an external audit.

Last full pass: December 2026.

## Automated, on every pull request

| Check                                                                                             | Tool                                 |
| ------------------------------------------------------------------------------------------------- | ------------------------------------ |
| No serious or critical violations in the main journeys                                            | axe in Playwright, desktop and phone |
| Accessibility score of 100 on the landing page, search and doctor profile                         | Lighthouse CI                        |
| Color pairs meet their contrast ratio in the light and dark themes                                | Unit test on the design tokens       |
| No screen scrolls sideways from 320 px to 1280 px wide                                            | `e2e/responsive-layout.spec.ts`      |
| Booking and cancelling as a patient, and adding and removing time off as a doctor, by keyboard    | `e2e/keyboard-navigation.spec.ts`    |
| Links and buttons keep the spaces between their words when a screen reader reads them             | `e2e/screen-reader-text.spec.ts`     |
| Focus stays on the page when the control in use goes away, and is never covered by the phone bars | `e2e/keyboard-navigation.spec.ts`    |

The keyboard tests press Tab until a control is reached. They never click or set focus directly, so an unreachable control fails the test.

## Checked in the last full pass

Run in Chromium with scripted key presses, on 11 screens as a visitor, patient and doctor, in desktop and phone sizes.

- **Keyboard:** every control can be reached and has a visible focus outline, and nothing traps focus.
- **Dialogs and sheets:** focus moves in on opening and returns to the button that opened them. If that button is gone, it moves to the nearest heading, list or the main content.
- **Announcements:** error summaries take focus. Result counts, "Just taken", unsaved changes and toasts are in live regions.
- **Zoom:** content fits without sideways scrolling at 400% (320 × 256 px).
- **Text spacing:** nothing is cut off with the WCAG 1.4.12 spacing, except the names listed below.
- **High contrast:** selected days, times, tabs and switches stay recognizable with forced colors.
- **Target size:** standalone links and buttons are at least 24 × 24 px.
- **Reduced motion:** animations are off when the system asks for it.

## Screen reader

NVDA 2026.3.3 with Chromium on Windows, December 2026, using its real keyboard commands. The announcements were read from NVDA's log, not judged by ear or by someone who uses a screen reader every day.

- **As a patient:** sign in, search for a doctor, choose a day and time, book, and cancel. Every step could be done, and each control says what it is for, for example "Cancel appointment: Tuesday 26 January, 10:20 with Dr. Julia Brenner".
- **Results are announced:** the number of doctors found, a missing confirmation when booking, "You're booked", and "Appointment cancelled".
- **As a doctor:** the headings and controls of the day, the week and the availability page were read, but no changes were made with NVDA.
- **Fixed:** words that only the layout separated were read as one, such as "Changetime" and "08:00Miriam Roth".

## Not done yet

- [ ] Screen reader: a session with someone who uses one every day, and changing availability with NVDA.
- [ ] Real phone: add and remove time off by touch on an Android phone.
- [ ] VoiceOver on macOS and iOS, and TalkBack on Android.

## Known limits

- In the doctor's week grid, long patient names are shortened, and larger text spacing shortens them more. The full name is in the appointment's accessible name and in the details that open from it.
- Calendar downloads and emails were not tested with a screen reader.
