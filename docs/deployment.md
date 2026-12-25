# Deployment

Every merge to `main` goes live by itself once CI has passed. How and why: [ADR 0012](adr/0012-build-on-vercel-and-test-before-going-live.md).

## First setup

Never put secret values in the repository, an issue or a chat. Create each secret with `openssl rand -hex 32` (Git Bash has `openssl`).

### 1. Vercel project

1. In Vercel, choose **Add New → Project** and import this repository.
2. Under **Environment Variables**, add the variables below.
3. Choose **Deploy**. This first build fails, because there is no database yet. That is expected.

| Variable                 | Environments        | Value                                       |
| ------------------------ | ------------------- | ------------------------------------------- |
| `BETTER_AUTH_SECRET`     | Production, Preview | a new secret, not the one from `.env.local` |
| `CRON_SECRET`            | Production, Preview | another new secret                          |
| `NEXT_PUBLIC_SENTRY_DSN` | Production          | optional, from the Sentry project           |
| `SENTRY_ORG`             | Production          | optional, the organization's short name     |
| `SENTRY_PROJECT`         | Production          | optional, the project's short name          |
| `SENTRY_AUTH_TOKEN`      | Production          | optional, an organization token from Sentry |

The contact details for the privacy page and the Impressum are described in [privacy.md](privacy.md).

`NEXT_PUBLIC_SITE_URL` and `BETTER_AUTH_URL` stay unset: the address comes from Vercel. The database variables come from the next step.

### 2. Database

1. In the Vercel project, open **Storage**, create a **Neon** database in **Frankfurt** and connect it to the project. Don't choose OIDC tokens as the credential type; the build could not run migrations.
2. Select the environments **Production** and **Preview**.
3. Under **Create database branch for deployment**, select **Preview** only.

The first deployment creates the tables and loads the demo data.

### 3. Vercel settings

1. **Environment Variables:** turn on access to the system environment variables.
2. **Deployment Protection:** keep **Standard Protection**, and create a secret under **Protection Bypass for Automation**.

### 4. GitHub settings

Under **Settings → Environments**, create `production`, allow only the branch `main`, and add these environment secrets:

| Secret                            | Where to find it                                       |
| --------------------------------- | ------------------------------------------------------ |
| `VERCEL_TOKEN`                    | Vercel account settings → Tokens                       |
| `VERCEL_ORG_ID`                   | Vercel team settings → General → Team ID               |
| `VERCEL_PROJECT_ID`               | Vercel project settings → General → Project ID         |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | the secret from Deployment Protection in the last step |

Under **Settings → Secrets and variables → Actions**, add for the scheduled jobs:

- the repository secret `CRON_SECRET`, with the same value as in Vercel
- the repository variable `SITE_URL`, the site's address without a slash at the end, for example `https://termio.example`

### 5. First release

Open **Actions → deploy → Run workflow** on `main`. It says which settings are missing, if any. Then run **reset-demo** and **reminders** once by hand to check the scheduled jobs.

## Afterwards

- **A release failed before going live:** the live site has not changed. Fix the cause and merge again.
- **Go back by hand:** in Vercel, open the previous production deployment and choose **Instant Rollback**. Migrations are not undone.
- **Custom domain:** add it in Vercel, change `SITE_URL`, and run the deploy workflow once.
- **Scheduled jobs:** GitHub pauses scheduled workflows in public repositories after 60 days without activity. Turn them on again under **Actions**.
