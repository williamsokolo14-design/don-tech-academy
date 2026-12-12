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

## Important implementation status

Code and API routes have been committed for the product areas above, but the repository is **not yet production-ready**. The following are external setup and verification gates, not completed actions:

- Create a dedicated Neon project/branch for this academy, enable Neon Auth, and configure the application environment variables.
- Apply SQL migrations `001` through `007` in numeric order using a direct, non-pooled database connection.
- Configure Cloudflare Stream and test real uploads, processing, and signed playback.
- Configure a private S3-compatible bucket, CORS, signed resource uploads/downloads, and pending-upload cleanup.
- Configure Paystack test credentials and complete end-to-end test payments and webhook verification.
- Run `npm ci`, lint, TypeScript checks, production build, and browser/security tests successfully on the latest commit. The package lockfile is committed and CI is configured.
- Deploy to a hosting provider and configure the production domain and secrets.
- Complete live instructor/student authorization tests, operational monitoring, backups, privacy/legal policies, and independent production security review.

No real service credentials belong in this repository. Do not reuse any DON SENTINEL database or credentials. Never commit secrets or paste them into chat.

## Local development

Requires Node.js 20.9 or later.

1. Clone this repository.
2. Run `npm ci` to install the exact versions in the committed lockfile.
3. Copy `.env.example` to `.env.local`.
4. Configure a dedicated Neon project and the required environment variables.
5. Apply migrations from `docs/database` in numeric order.
6. Run `npm run dev`.

Useful scripts:

- `npm run lint`
- `npm run typecheck`
- `npm run build`

See `docs/database/README.md`, `docs/architecture/neon-auth-setup.md`, `docs/architecture/course-resources.md`, and `docs/operations/production-readiness.md` before configuring the backend.
