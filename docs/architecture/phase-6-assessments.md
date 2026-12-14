# Phase 6 — Assessments and examinations

## Implemented in the repository
- PostgreSQL schema for quizzes, exams, assignments, questions, answer options, attempts and answer records.
- Assessment authoring workspace for super admins and instructors.
- Instructors are restricted to courses assigned through `course_instructors`.
- Course/module association, assessment publication, duration, attempt limits and pass marks.
- Objective question types: single choice, multiple choice and true/false.
- Written question types: short answer and essay.
- Student assessment catalogue, attempt start/resume, question display and answer saving.
- Server-side attempt ownership, enrolment, publication-window, attempt-count and expiry checks.
- Server-side automatic grading for objective questions.
- Written-answer review queue and manual grading interface for authorized instructors/super admins.
- Fully graded attempts enter a super-admin approval queue. Student score, pass/fail and answer review remain hidden until the administrator approves the result.

## Security controls in code
- Students must have an active or completed enrolment in the assessment's course before starting.
- Correct-option flags are omitted from student-facing question payloads until release is permitted.
- Client-submitted scores, pass flags, attempt numbers, role, start time and expiry are not trusted.
- Attempt creation is serialized against the assessment row to reduce concurrent attempt-limit races.
- Student answer writes lock the attempt and reject closed/expired attempts.
- Submitted attempts cannot be edited by students.
- Instructors can only author/review assessments for courses assigned to them.
- Written grading validates awarded points against the question's maximum and records the reviewer.
- Only a super administrator can approve and release final results; approval is audited.

## Migrations
- `003_assessments.sql` and its assessment tables are present in the Neon `don-tech-academy` production branch.
- `005_assessment_result_approval.sql` adds `approved_at` / `approved_by`, preserves previously graded results, and creates the administrator approval queue.
- Migration 005 was tested on an isolated child branch, then applied and verified on the Neon production branch on 2026-12-14. A manual snapshot was created before applying it.

## Verification boundary / remaining work
- GitHub Actions has passed lint, TypeScript checking and production build for the deployed revision.
- The new result endpoint was exercised through the live app and returned the expected 404 for a deliberately nonexistent attempt ID, confirming the database query (including approval columns) executed without a server error.
- The administrator approval queue correctly rejects the existing student session with 403 Forbidden.
- Production currently contains no assessment definitions, questions or attempts. Real objective grading, written grading, administrator approval and student result release therefore have not been end-to-end tested with a real assessment.
- The student timer displays the server expiry time but does not automatically submit at zero; the server rejects writes/submissions after expiry and marks the attempt expired.
- Timed-out attempts are marked expired; automatic finalization/grading of saved answers on expiry remains outstanding.
- Assessment editing/deletion after creation, scheduled availability controls in the authoring UI, question reordering, and richer assignment upload workflows remain outstanding.
- Automated test coverage, audit-event integration for grading, and operational rate limiting remain outstanding.
