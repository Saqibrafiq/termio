# What the app stores

The facts behind the public [privacy page](<../src/app/(legal)/privacy/page.tsx>). Change both when the app stores something new.

| Data                                        | Where                     | Deleted                                                              |
| ------------------------------------------- | ------------------------- | -------------------------------------------------------------------- |
| Demo patient (made-up name and email)       | `user`                    | nightly reset, once older than 24 hours                              |
| Appointments of demo patients, with reason  | `appointments`            | with the patient                                                     |
| Demo emails                                 | `outbox_emails`           | nightly reset, once older than 24 hours                              |
| Session (no IP address, no browser details) | `session`, sign-in cookie | with the patient, or nightly once expired (24 hours without a visit) |
| Keyed hash of the IP address, attempts      | `rate_limits`             | nightly reset, once older than 24 hours                              |
| Theme                                       | browser, `localStorage`   | by the visitor                                                       |
| Last search, dismissed demo notice          | browser, `sessionStorage` | when the tab closes                                                  |
| Page speed                                  | Vercel Speed Insights     | by Vercel                                                            |
| Errors, without personal data               | Sentry, only if turned on | by Sentry                                                            |

## Contact details

The operator's name, email and address are not in this public repository. They come from three variables in the Vercel project, for **Production** only:

| Variable           | Example                                         | Effect                                    |
| ------------------ | ----------------------------------------------- | ----------------------------------------- |
| `OPERATOR_NAME`    | `Jonas Weber`                                   | shown on the privacy page, with the email |
| `OPERATOR_EMAIL`   | `contact@example.com`                           | required together with the name           |
| `OPERATOR_ADDRESS` | `Example Street 1 \| 91052 Erlangen \| Germany` | optional; adds the Impressum and its link |

Put `|` between the lines of the address. The pages are built with these values, so run the deploy workflow after changing them.
