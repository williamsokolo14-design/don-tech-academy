# Phase 6 — Assessments and examinations

## Implemented in the repository
- PostgreSQL migration for quizzes, exams, assignments, questions, answer options, attempts and answer records.
- Assessment authoring workspace for super admins and instructors.
- Instructors are restricted to courses assigned through `course_instructors`.
- Course/module association, assessment publication, duration, attempt limits and pass marks.
- Objective question types: single choice, multiple choice and true/false.
- Written question types: short answer and essay.
- Student assessment catalogue, attempt start/resume, question display and answer saving.
- Server-side attempt ownership, enrolment, publication-window, attempt-count and expiry checks.
- Server-side automatic grading for objective questions.
- Written-answer review queue and manual grading interface for authorized instructors/super admins.
- Private student result view; final pass/fail is set after all written answers are reviewed.

## Security controls in code
- Students must have an active or completed enrolment in the assessment's course before starting.
- Correct-option flags are omitted from student-facing question payloads.
- Client-submitted scores, pass flags, attempt numbers, role, start time and expiry are not trusted.
- Attempt creation is serialized against the assessment row to reduce concurrent attempt-limit races.
- Student answer writes lock the attempt and reject closed/expired attempts.
- Submitted attempts cannot be edited by students.
- Instructors can only author/review assessments for courses assigned to them.
- Written grading validates awarded points against the question's maximum and records the reviewer.

## Migrations
- `003_assessments.sql` and its assessment tables are present in the Neon `don-tech-academy` production branch.
- `005_assessment_result_approval.sql` adds `approved_at` / `approved_by`, preserves previously graded results, and creates the administrator approval queue. It was applied and verified on the Neon production branch on 2026-12-14.
- The migration was first tested on an isolated child branch. A manual Neon snapshot was created before applying it to the production branch.

## Remaining work / verification boundary
- No dependency installation, typecheck, lint, production build, browser test, or database integration test has been run.
- No live database is connected and no migration has been applied.
- The current student timer displays the server expiry time but does not automatically submit at zero; the server rejects writes/submissions after expiry and marks the attempt expired.
- Timed-out attempts are marked expired; an automatic finalization/grading workflow for saved answers on expiry remains outstanding.
- Assessment editing/deletion after creation, scheduled availability controls in the authoring UI, question reordering, and richer assignment upload workflows remain outstanding.
- Automated test coverage, audit-event integration for grading, and operational rate limiting remain outstanding.
- Do not treat this feature as production-verified until the database migration, auth/session integration, build, tests and end-to-end flows have been exercised with a dedicated development Neon project.
