# 0012: Build on Vercel and test each version before it goes live

- Status: accepted
- Date: 2026-12-25

## Context

The plan was to migrate the production database from GitHub Actions, build there, deploy the result, test the live site and roll back on failure. Two things speak against it. The build prerenders the doctor profiles, so it needs the database, and Vercel does not hand out secret values to outside builds. The database password would have to live in GitHub as well. And visitors would see a broken version until the rollback.

## Decision

- Vercel builds the app. Its build command first runs `pnpm db:prepare-deployment`, which applies migrations and loads the demo data into a database that is still empty. It never changes a database with data beyond the migrations.
- On `main`, `deploy.yml` runs after every CI job has passed. It creates a production build that is not live yet, runs the smoke test (`e2e/smoke.spec.ts`) on its own address, makes it live, and runs the smoke test again on the live site. If that fails, the previous version goes live again.
- Pull requests get a preview from Vercel with their own copy of the database (a Neon branch). Vercel does not deploy `main` by itself.
- The site address comes from Vercel's variables, so previews and a later custom domain need no setting.
- Functions run in Frankfurt, next to the database.

## Alternatives

- **Build in GitHub Actions and upload the result:** needs a second copy of every build secret.
- **Vercel's automatic production deployments:** simpler, but a version that builds and does not work would go live.

## Consequences

- Migrations run before the new version is live, and a rollback does not undo them. The old version must keep working with the new schema: add first, remove in a later release.
- The smoke test before release uses the production database. It books one appointment as a demo patient, which the nightly reset removes.
- The free Vercel plan can roll back one version, which is what the workflow needs.
