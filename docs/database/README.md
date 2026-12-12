# Database setup and migration order

The academy database must be separate from every other project. Never reuse DON SENTINEL credentials, Neon projects, branches, or databases.

## Required environment

Set `DATABASE_URL` to the Neon pooled connection string for normal application requests. Keep the unpooled/direct connection string separately for migration execution. Both must remain server-side secrets.

## Apply migrations

Apply these SQL files in numeric order against a dedicated development database, after reviewing them:

1. `001_core_schema.sql`
2. `002_security_audit.sql`
3. `003_assessments.sql`
4. `004_certificates.sql`
5. `005_payments.sql`
6. `006_notifications.sql`
7. `007_course_resources.sql`

Use a direct, non-pooled Neon connection for schema migrations. These files are committed as source; they have not been applied to a live database by this repository workflow. Do not run them against a production database before testing them on a disposable development branch and taking a backup.

## Authentication setup

Configure `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` as described in `docs/architecture/neon-auth-setup.md`, then set `DATABASE_URL`.

## Registration and roles

Registration creates an identity through Neon Managed Auth and calls `POST /api/profile/provision`. The server verifies the authenticated session and creates a student profile. The endpoint never accepts a role from the browser. Instructor and super-admin privileges must be assigned through a trusted administrative process.

## Verification checklist

- [ ] Create a dedicated Neon project/branch and enable Neon Managed Auth.
- [ ] Apply all seven SQL migrations to a development database.
- [ ] Configure application environment variables in a secret manager.
- [ ] Register a new user and verify a student profile is created.
- [ ] Verify repeat provisioning does not change the existing role.
- [ ] Verify a disabled profile cannot access any dashboard or API.
- [ ] Verify student cannot access instructor/admin functions.
- [ ] Verify instructor cannot access student/admin functions.
- [ ] Verify super-admin-only APIs reject non-admin users.
- [ ] Run typecheck, lint, production build, and browser-level tests.
- [ ] Test backup and restore before production launch.

A committed route or SQL file is not proof of a live integration. Record each live test and its result separately.
