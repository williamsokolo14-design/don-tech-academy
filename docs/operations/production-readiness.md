# DON TECH ACADEMY — production readiness

This document separates committed application code from integrations that still require real infrastructure and verification. A green code check alone does not make the academy production-ready.

## Implemented in the repository

- Public academy landing page, programme catalogue, and course detail pages.
- Neon Managed Auth SDK integration, sign-in/registration screens, server session checks, profile provisioning, and role-based route protection.
- Super-admin user administration for student/instructor roles and account activation.
- Course/programme creation, publication controls, curriculum authoring, instructor assignment, and assigned-instructor content workspace.
- Student enrolment requests, admin review, lesson content, lesson progress, and course completion.
- Assessment creation, question authoring, student attempts, objective grading, manual written-answer review, and results.
- Certificate issuance, PDF generation, public verification, and revocation.
- Paystack initialization/verification/webhook foundation with signature and transaction checks.
- Announcements and in-app notifications.
- Cloudflare Stream direct upload preparation, admin upload interface, and signed playback integration.
- GitHub Actions validation workflow for dependency installation, lint, typecheck, and production build.

## Not yet verified against live services

- Neon project/branch creation, Neon Auth configuration, database migrations, connection pooling, and registration/session behavior.
- Initial super-admin provisioning in the academy database.
- Cloudflare API token, upload, processing, signed playback, and large-file/resumable upload behavior.
- S3-compatible bucket, CORS, signed upload/download, and lifecycle cleanup for pending resource uploads.
- Paystack test-mode checkout, webhook delivery, idempotency, reconciliation, and refunds.
- Real email delivery, SMS/push notifications, and notification queueing.
- Deployment, production domain, TLS, secret management, backups, restore, monitoring, and alerting.
- Full browser, integration, accessibility, and security testing.

## Required launch sequence

1. Create a dedicated Neon project/branch for DON TECH ACADEMY. Do not reuse DON SENTINEL infrastructure.
2. Enable Neon Managed Auth and configure the environment variables listed in `.env.example`.
3. Apply SQL migrations `001` through `007` to a disposable development branch using a direct connection. Verify every migration and test backup/restore.
4. Register the owner account, verify the account, and promote it using the controlled process in `initial-super-admin.md`.
5. Sign in as each role and test the role/ownership matrix in `../security/role-access-matrix.md`.
6. Configure Cloudflare Stream and complete upload, processing, signed playback, access-denial, and expiry tests.
7. Configure Paystack test credentials in the hosting secret manager. Test successful, failed, duplicate, mismatched, and replayed payment/webhook cases.
8. Resolve all GitHub Actions lint, typecheck, and production build failures. Keep the workflow green on the latest main commit.
9. Deploy to a staging environment, run browser-level tests on mobile and desktop, and complete an independent security review.
10. Configure production secrets, domain/TLS, monitoring, error reporting, backups, retention, privacy notice, terms, and incident response before accepting real users or money.

## Known technical limitations to close

- A committed npm package lockfile is now present and CI uses `npm ci`; keep it synchronized whenever dependencies change.
- The latest main commit has passed GitHub Actions dependency installation (`npm ci`), lint, TypeScript checking, and production build. Re-run these checks after any subsequent code changes.
- Cloudflare direct upload currently uses the standard form upload flow; resumable TUS upload for very large files is not implemented.
- Course resource storage supports files up to 50 MB; abandoned pending uploads need a scheduled cleanup process.
- Video transfer completion does not guarantee Cloudflare processing completion. The admin workflow must verify processing before publishing a lesson.
- Learner progress is currently client-reported and is not proof of video watch time.
- Notification fan-out is synchronous; move high-volume delivery to a background queue before scale.
- Rate limiting, CSRF/origin review, comprehensive audit-log hardening, instructor/student data privacy tests, and dependency/security scanning remain release requirements.
- Instructor course editing is scoped by `course_instructors`; all future instructor features must preserve the same course-ownership checks.

## Release rule

Do not advertise the platform as production-ready, accept real payments, or onboard real students until the live service checks above have been completed and documented. No credentials should be committed to GitHub or pasted into chat.
