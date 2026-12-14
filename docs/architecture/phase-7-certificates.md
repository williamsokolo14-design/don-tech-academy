# Phase 7 — Certificates and public verification

## Implemented in the repository
- Certificate records tied to a completed course enrolment.
- Course completion automatically creates a `certificate_drafts` record through a database trigger, preserving student/course name snapshots.
- Super-admins can preview a clearly watermarked draft PDF, then approve and issue the official certificate.
- Approval creates the certificate record and verification credentials; the private final PDF is generated on download.
- Unique certificate number and cryptographically random verification code.
- Snapshot of the learner and course names at issuance time.
- Student certificate wallet.
- Server-generated PDF certificate using `pdf-lib`.
- Public verification page and API.
- Public verification distinguishes valid, revoked and unknown certificate records.
- Super-admin certificate revocation requires a reason and is recorded in the audit_events table.
- Certificate issuance is also recorded in audit_events.
- Certificate PDF access is restricted to its owner or a super administrator.
- Duplicate issuance for the same enrolment is rejected.

## Security and integrity rules
- The issuance endpoint accepts only an enrolment ID, not client-provided names or certificate identifiers.
- Only enrolments already marked `completed` qualify.
- The enrolment row is locked during issuance and the database enforces one certificate per enrolment.
- Verification codes are generated server-side using Node cryptographic randomness.
- Public verification exposes only the certificate holder, course, number, issue date and validity status.
- PDF downloads are private/no-store and require the certificate owner or super-admin session.
- Revocation is a privileged super-admin action; revoked certificates cannot be downloaded as PDFs and public verification reports them as revoked.

## Migration and dependency
- Apply `docs/database/004_certificates.sql` after migrations 001, 002 and 003.
- `pdf-lib` was added to `package.json`. Dependencies have not been installed and no package lock has been generated in this workflow.

## Migration and verification
- `006_certificate_drafts.sql` adds the draft queue, completion trigger, and backfill for completed enrolments. It was tested on an isolated Neon child branch, including both status-transition and insert-trigger paths, then applied to the Neon `don-tech-academy` production branch on 2026-12-14.
- Production currently has no completed enrolments or issued certificates, so live certificate issuance, PDF download, and public verification could not be end-to-end exercised.

## Verification boundary / remaining work
- The `certificates` table is present in the Neon `don-tech-academy` production branch. Full live PDF download and public verification tests remain outstanding.
- No TypeScript check, lint, production build, PDF rendering test, browser test or end-to-end test has been run.
- Certificate issuance currently requires a super administrator to issue each certificate manually.
- Automated issuance after course completion is not implemented.
- Certificate revocation workflow, audit-event integration, certificate design review, and Unicode font embedding for names outside the standard PDF font character set remain outstanding.
- The current course-completion rule is based on published lesson progress; administrators should confirm completion records before issuing.
- Do not treat certificates as production-verifiable until the database migration and full issuance/download/public-verification flows have been tested on a dedicated development environment.
