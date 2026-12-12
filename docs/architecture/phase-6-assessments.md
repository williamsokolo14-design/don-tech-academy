# Phase 6 — Assessments and examinations

## Scope committed
- PostgreSQL schema for quizzes, exams, assignments, questions, answer options, attempts and responses.
- Assessment settings include publication state, course/module scope, duration, attempt limit, pass mark and availability window.
- Objective question types: single choice, multiple choice and true/false.
- Written question types: short answer and essay, designed for manual review.
- Attempt records include server-owned timestamps, expiry, status and grading fields.

## Security requirements
- Students must have an active or completed enrolment in the assessment's course before starting.
- Only published assessments within their availability window may be attempted.
- Attempt limits and expiry are enforced by trusted server code, never by browser values.
- Correct-option flags and grading explanations must never be returned in pre-submission student payloads.
- Submitted attempts and their answers must become immutable to the student.
- Super admins may manage all assessments. Instructors may manage only courses explicitly assigned through `course_instructors`.
- Never trust a client-submitted score, pass flag, attempt number, role, start time or expiry.
- Objective grading is server-side. Written responses remain pending review until an authorized instructor or super admin grades them.

## Migration
Apply `docs/database/003_assessments.sql` after migrations 001 and 002 on the academy's dedicated PostgreSQL database. The migration has not been applied to a live database in this project.

## Not yet complete or verified
This commit establishes the database foundation only. Assessment authoring screens, student test-taking UI, attempt/submission APIs, automatic grading, manual review, timed-session enforcement, and automated tests remain to be implemented and verified. No claim is made that assessments are live.
