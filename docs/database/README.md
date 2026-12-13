# Database setup and migration order

The academy uses a dedicated Neon project. Never reuse DON SENTINEL credentials, Neon projects, branches, or databases.

## Provisioned academy database

- Neon project: `don-tech-academy` (`round-term-00708619`)
- Region: `aws-eu-central-1`
- Production branch: `production` (`br-fancy-tooth-bgz69e2s`)
- Database: `don_tech_academy`
- Neon Managed Auth: enabled on the production branch.
- Render application: https://don-tech-academy.onrender.com

The seven schema migrations below were first applied to an isolated `schema-validation` branch, checked successfully, and then applied to the production branch. The production database currently contains the academy schema tables. The validation branch is retained for comparison/testing.

## Required environment

Set `DATABASE_URL` to the Neon pooled connection string for normal application requests. Keep any unpooled/direct connection string separately for schema migration execution. Both must remain server-side secrets.

The Render service has `DATABASE_URL`, `NEON_AUTH_BASE_URL`, and `NEON_AUTH_COOKIE_SECRET` configured. Never put their values in source control or chat.

## Migration order

These migrations have been applied to the current production branch:

1. `001_core_schema.sql`
2. `002_security_audit.sql`
3. `003_assessments.sql`
4. `004_certificates.sql`
5. `005_payments.sql`
6. `006_notifications.sql`
7. `007_course_resources.sql`

For future schema changes, test on a disposable development branch first, then review and apply to the production branch. Use a direct, non-pooled connection for migration execution.

## Authentication setup

Neon Managed Auth (Better Auth) is enabled for the academy. The Render preview origin is allowlisted, and localhost is disabled on the production branch. Email/password sign-in requires email verification. The current sender uses Neon's shared email provider; configure and test a dedicated SMTP provider before public production launch.

## Registration and roles

Registration creates an identity through Neon Managed Auth and calls `POST /api/profile/provision`. The server verifies the authenticated session and creates a student profile. The endpoint never accepts a role from the browser. Instructor and super-admin privileges must be assigned through a trusted administrative process.

See `docs/operations/initial-super-admin.md` for the owner setup procedure. The first owner must register and verify an account before it can be promoted to super-admin.

## Verification checklist

- [x] Create a dedicated Neon project and production branch.
- [x] Enable Neon Managed Auth and allowlist the Render preview origin.
- [x] Apply all seven SQL migrations to a validation branch and production branch.
- [x] Configure the Render database and Neon Auth environment variables.
- [ ] Complete a real registration, email verification, login, password reset, and profile provisioning test.
- [ ] Register the academy owner and assign the first super-admin role.
- [ ] Verify repeat provisioning does not change the existing role.
- [ ] Verify a disabled profile cannot access any dashboard or API.
- [ ] Verify student cannot access instructor/admin functions.
- [ ] Verify instructor cannot access student/admin functions.
- [ ] Verify super-admin-only APIs reject non-admin users.
- [ ] Run browser-level authorization tests and an independent security review.
- [ ] Test backup and restore before public production launch.

A committed route or SQL file is not proof of a live integration. Record each live test and its result separately.
