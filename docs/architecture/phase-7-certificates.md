# Phase 7 — Certificates and public verification

## Implemented in the repository
- Course completion automatically creates a `certificate_drafts` record through a database trigger, preserving student/course name snapshots.
- Super-admins can preview a clearly watermarked draft PDF, then approve and issue the official certificate.
- Approval creates the certificate record and verification credentials; the private final PDF is generated on download.
- Unique certificate number and cryptographically random verification code.
- Snapshot of the learner and course names at issuance time.
- Student certificate wallet.
- Server-generated PDF certificate using `pdf-lib`.
- Public verification page and API.
- Public verification distinguishes valid, revoked and unknown certificate records.
- Super-admin certificate revocation requires a reason and is recorded in the `audit_events` table.
- Certificate issuance is recorded in `audit_events`.
- Certificate PDF access is restricted to its owner or a super administrator.
- Duplicate issuance for the same enrolment is rejected.

## Security and integrity rules
- The issuance endpoint accepts only a pending draft ID, not client-provided names or certificate identifiers.
- A draft is eligible only while its enrolment remains marked `completed`.
- The draft and enrolment rows are locked during issuance, and the database enforces one certificate per enrolment.
- Verification codes are generated server-side using Node cryptographic randomness.
- Public verification exposes only the certificate holder, course, number, issue date and validity status.
- PDF downloads are private/no-store and require the certificate owner or super-admin session.
- Revocation is a privileged super-admin action; revoked certificates cannot be downloaded as PDFs and public verification reports them as revoked.

## Migrations and dependencies
- `004_certificates.sql` creates the issued-certificate table after migrations 001–003.
- `006_certificate_drafts.sql` adds the automatic draft queue, enrolment-completion trigger and backfill for completed enrolments.
- `006_certificate_drafts.sql` was tested on an isolated Neon child branch, including both status-transition and insert-trigger paths, then applied to the Neon `don-tech-academy` production branch on 2026-12-14.
- `pdf-lib` is a project dependency and is installed through the lockfile.

## Verification boundary / remaining work
- The certificate and draft tables are present in the Neon `don-tech-academy` production branch.
- Production currently has no completed enrolments or issued certificates. Therefore real issuance, final PDF download, public verification and revocation have not been end-to-end tested with a live certificate.
- The CI workflow has passed lint, TypeScript checking and production build for the earlier deployed revision; the current certificate-draft revision is awaiting its latest CI result.
- Certificate issuance remains deliberately manual: a super administrator must approve each automatically prepared draft.
- The final PDF uses standard PDF fonts; names outside their supported character set may require embedded Unicode fonts.
- Course completion currently follows published lesson progress. Assessment pass requirements are not part of the completion rule and should be defined separately if the academy requires them.
