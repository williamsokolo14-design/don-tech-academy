# DON TECH ACADEMY — production readiness

This document separates repository implementation from infrastructure and runtime checks. A green code check does not by itself make the academy production-ready.

## Implemented in the repository

- Public academy landing page, programme catalogue, and course detail pages.
- Neon Managed Auth integration, registration/sign-in screens, server session checks, profile provisioning, and role-based route protection.
- Super-admin user administration for student/instructor roles and account activation, with safeguards around privileged roles.
- Course/programme creation, publication controls, curriculum authoring, instructor assignment, and assigned-instructor content workspace.
- Student enrolment requests, admin review, lesson content, lesson progress, and course completion.
- Assessment creation, question authoring, student attempts, objective grading, manual written-answer review, and results.
- Certificate issuance, PDF generation, public verification, and revocation.
- Paystack initialization/verification/webhook foundation with provider signature and transaction checks.
- Announcements and in-app notifications.
- Cloudflare Stream upload preparation, admin upload interface, and signed playback integration.
- Private S3-compatible course-resource upload/download integration.
- GitHub Actions CI for dependency installation, lint, TypeScript checking, and production build.
- Same-origin checks on the reviewed browser mutation endpoints. Provider webhooks use their own signature verification and are intentionally excluded from browser-origin checks.

## Infrastructure configured

- Dedicated Neon project and production branch for DON TECH ACADEMY; do not reuse DON SENTINEL infrastructure.
- Seven SQL migrations have been applied and the production schema was verified. The production database currently has no learner profiles.
- Neon Auth is enabled with email/password and email verification; the Render hostname is configured as a trusted origin.
- Render web service exists at https://don-tech-academy.onrender.com, tracks the GitHub `main` branch, and has automatic deploy on commit enabled.
- Render application environment includes the database/auth connection settings and public application URL. Secret values are not documented here.

## Verified

- Latest repository commit at the time of this update passed GitHub Actions: `npm ci`, lint, TypeScript checking, and production build.
- The deployed public homepage and sign-in route were browser-checked. The unauthenticated admin route redirects to sign-in.
- The Render service configuration reports automatic deployment on commits to `main`.

## Still unverified or blocked

- The latest security commit has not yet appeared in Render's deployment history. Do not assume the live site contains the latest `main` commit until the deployment SHA is checked.
- Registration, OTP/email delivery, session persistence, password recovery, and role workflows need real browser tests using dedicated test accounts.
- Initial owner/super-admin provisioning has not been completed. Do not promote an account without the owner's explicit authorization.
- Cloudflare Stream credentials, upload, processing, signed playback, and large-file/resumable upload behavior need live tests. Resumable TUS upload is not implemented.
- Cloudflare R2 is not activated. Resource storage cannot be considered operational until a bucket/provider is configured, CORS and signed upload/download are tested, and pending-upload cleanup is added. R2 activation may involve billing and requires owner approval.
- Paystack credentials have not been validated for test mode. Checkout, webhook delivery, idempotency, mismatch/replay cases, refunds, and reconciliation remain untested. Do not accept real payments yet.
- Custom SMTP and reliable production email delivery are not configured. SMS/push delivery and notification queueing are not implemented.
- Course resource uploads are limited to 50 MB. Abandoned pending uploads need scheduled cleanup.
- Video transfer completion does not guarantee Cloudflare processing completion. Admins must verify processing before publishing a lesson.
- Learner progress is client-reported and is not proof of video watch time.
- Notification fan-out is synchronous; use a background queue before scaling.
- Full role-by-role authorization/ownership tests, accessibility checks, rate limiting, audit-log hardening, privacy tests, dependency/security scanning, backups/restore, monitoring, and incident response still need completion.
- Custom domain, privacy notice, terms, retention policy, and operational support procedures are required before public launch.

## Next release sequence

1. Confirm Render deploys the latest green `main` commit; investigate the deployment webhook if it does not.
2. Complete registration, email OTP, sign-in, session, password recovery, and role-based browser tests using non-privileged test accounts.
3. Complete authorization/ownership and cross-origin mutation tests for every role and API route.
4. Obtain approval before enabling any paid Cloudflare storage tier or creating billable infrastructure; then configure and test video and resource storage.
5. Configure Paystack test credentials in the hosting secret manager and complete sandbox transaction/webhook tests.
6. Provision the owner account and initial super-admin only through the documented controlled process and with explicit authorization.
7. Configure SMTP, monitoring, backups, restore tests, domain/TLS, privacy/legal pages, and operational procedures.
8. Run full mobile and desktop regression tests and an independent security review before accepting real learners or money.

## Release rule

Do not advertise the platform as production-ready, accept real payments, or onboard real students until the live service checks above have been completed and documented. Never commit secrets to GitHub or paste them into chat.
