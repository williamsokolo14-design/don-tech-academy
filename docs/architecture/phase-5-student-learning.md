# Phase 5 — Student enrolment and learning foundation

## Implemented in the repository

- Student course discovery and learner dashboard.
- Enrolment requests are created with `pending` status.
- Super administrators can review pending requests and approve or decline them.
- Only `active` or `completed` enrolments grant access to non-preview lessons.
- Published preview lessons can be viewed by authenticated student accounts.
- Student lesson progress is stored in `lesson_progress`.
- Students can mark a published lesson complete.
- An active enrolment is marked completed when all currently published lessons in the course have completion records.
- Public course details expose published lessons only; draft lessons are not shown.
- Student APIs and administrative review endpoints enforce server-side role checks.

## Important boundaries

- The enrolment approval endpoint is a manual administrative access workflow. It is not proof of payment and must not be represented as Paystack verification.
- Paystack checkout, transaction records, signed webhook verification, refunds, and automatic paid enrolment activation are not implemented.
- Video asset IDs may be stored on lessons, but no Cloudflare Stream, Mux, or other video provider is connected. The lesson page currently displays a clear placeholder instead of claiming playback works.
- The progress action currently records completion and the submitted last position. It does not yet capture real-time playback events or automatically save video position.
- There is no instructor ownership workflow yet; course and curriculum authoring remains restricted to super administrators.
- Completion is based on lessons published at the time the completion check runs. If an administrator later adds more published lessons, completion recalculation/reopening rules need to be designed.

## Required database

Apply these existing migrations to a dedicated development database, in order:

1. `docs/database/001_core_schema.sql`
2. `docs/database/002_security_audit.sql`

No live database has been provisioned or migrated by this implementation.

## Verification still required

- Install dependencies and generate/commit a package lock.
- Run lint, TypeScript typecheck, production build, and route tests.
- Verify Neon Auth session behavior against a configured Neon project.
- Apply both migrations to a disposable database and test the constraints.
- Test student/admin authorization boundaries, duplicate enrolment requests, declined-request resubmission, lesson completion, and course completion.
- Add rate limiting and audit-event writes to administrative enrolment decisions.
