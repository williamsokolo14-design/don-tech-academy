# Neon Managed Auth setup

The repository now contains an initial Next.js integration for Neon Managed Auth (Better Auth). This code is not active until a separate DON TECH ACADEMY Neon project has Managed Auth enabled and its environment values are configured.

## Before running the app

1. Create or select a dedicated Neon project for DON TECH ACADEMY. Do not use DON SENTINEL's database or credentials.
2. Enable Managed Auth on the intended Neon branch.
3. Add the local and production application origins to the branch's trusted domains.
4. Set `NEON_AUTH_BASE_URL` to the branch's Managed Auth URL.
5. Generate a unique `NEON_AUTH_COOKIE_SECRET` (32+ characters).
6. Set `DATABASE_URL` to the academy database's pooled connection string when database-backed profile and LMS features are enabled.
7. Configure the same environment variables in the deployment platform's secret manager. Never commit real values.

## Current application routes

- `/login` — email/password sign-in.
- `/register` — email/password registration.
- `/api/auth/*` — Neon Managed Auth handler.
- `/dashboard` — authenticated landing page.
- `/` and `/programmes` — public routes.

The registration form does not accept a role field. Role assignment and profile synchronization are not yet implemented. Until that server-side work is complete, do not treat a successful authentication account as a fully provisioned LMS student profile.

## Verification required

After configuration, test all of the following in a real environment:

- Register a new test account.
- Sign out and sign in again.
- Confirm the session survives a page reload.
- Confirm signed-out access to `/dashboard` redirects to `/login`.
- Confirm direct unauthenticated requests to protected APIs are rejected.
- Confirm an incorrect password produces a useful error.
- Confirm sign-out invalidates the session.
- Test password recovery and email verification according to the branch's Auth settings.

## Status

Integration code committed; provider provisioning, environment configuration, dependency installation, build, browser tests, and live authentication verification remain outstanding.
