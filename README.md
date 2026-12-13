# DON TECH ACADEMY

**Learn. Build. Innovate.**

DON TECH ACADEMY is a mobile-responsive learning management platform for technology education, built with Next.js, TypeScript, Tailwind CSS, Neon Managed Auth, and PostgreSQL.

## Product areas in the repository

- Public academy landing page, programme catalogue, and course pages.
- Neon Managed Auth sign-in, registration, password recovery, server-side profile provisioning, and role checks.
- Super-admin, instructor, and student dashboards, including user administration and course-scoped instructor assignments.
- Programme/course catalogue and curriculum management, including private downloadable course resources.
- Student enrolment requests, admin approval, lesson notes, progress tracking, and course completion.
- Assessment authoring, attempts, objective grading, and manual review workflows.
- Certificate issuance, PDF generation, public verification, and revocation.
- Paystack checkout foundation with signed webhook and independent transaction verification.
- Announcements, in-app notifications with read status, and an admin payments ledger.
- Cloudflare Stream direct-upload and signed-playback foundation, including an admin upload control.
- Private S3-compatible resource storage with verified uploads and signed enrolment-gated downloads.

## Technology

- Next.js App Router, React, TypeScript
- Tailwind CSS
- Neon Managed Auth (Better Auth managed by Neon)
- PostgreSQL via Neon
- Paystack for Nigerian payments
- Cloudflare Stream for hosted video
- PDF generation with pdf-lib

## Infrastructure status (13 December 2026)

- Dedicated Neon project: `don-tech-academy` (`round-term-00708619`), owned by the Don Tech organization, in AWS eu-central-1.
- Production branch: `production` (`br-fancy-tooth-bgz69e2s`).
- Database: `don_tech_academy`.
- Neon Managed Auth (Better Auth) is enabled. The Render preview origin is allowlisted; localhost is disabled on the production branch.
- SQL migrations `001` through `007` were tested on an isolated validation branch and applied to the production branch. The expected academy tables are present.
- Render service: https://don-tech-academy.onrender.com. Latest environment-configured deployment completed with status `live`.
- Render has the pooled `DATABASE_URL`, `NEON_AUTH_BASE_URL`, and the existing cookie secret configured. Secrets are not stored in this repository.

## Remaining launch gates

The codebase and core database are not yet proof of a production-ready academy. These external setup and verification tasks remain:

- Complete a real registration, email-verification, sign-in, password-reset, and profile-provisioning test. The shared Neon email sender is currently configured; production-grade custom SMTP should be configured before public launch.
- Register the academy owner account and grant its first super-admin role through the documented owner-controlled database procedure.
- Configure Cloudflare Stream and test real uploads, processing, and signed playback.
- Configure a private S3-compatible bucket, CORS, signed resource uploads/downloads, and pending-upload cleanup.
- Configure Paystack test credentials and complete end-to-end test payments and webhook verification. Do not enable live payments before testing.
- Run browser-level functional tests, authorization tests, and an independent production security review.
- Configure monitoring, backups and a tested restore procedure, privacy/legal policies, and operational support.
- Integrate the saved official DON TECH metallic circuit logo into the site assets and app icon.

No real service credentials belong in this repository. Do not reuse any DON SENTINEL database or credentials. Never commit secrets or paste them into chat.

## Local development

Requires Node.js 20.9 or later.

1. Clone this repository.
2. Run `npm ci` to install the exact versions in the committed lockfile.
3. Copy `.env.example` to `.env.local`.
4. Use a separate development branch/database and configure the required environment variables.
5. Apply migrations from `docs/database` in numeric order.
6. Run `npm run dev`.

Useful scripts:

- `npm run lint`
- `npm run typecheck`
- `npm run build`

See `docs/database/README.md`, `docs/architecture/neon-auth-setup.md`, `docs/architecture/course-resources.md`, and `docs/operations/production-readiness.md` before configuring the backend.
