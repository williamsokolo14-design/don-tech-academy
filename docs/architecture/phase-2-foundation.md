# Phase 2 — Platform foundation and access control

## Decisions and boundaries

- PostgreSQL is the target relational database.
- Neon Managed Auth is the selected authentication provider for the application integration. A dedicated Neon project and Managed Auth branch still need to be provisioned and configured.
- The application must derive identity from a verified server-side session. Never trust a user ID, role, or organisation supplied by the browser.
- Roles: `super_admin`, `instructor`, `student`.
- New accounts must receive the `student` role by default. Instructor and super-admin privileges are granted only by an authorized administrator through a server-side operation.
- Payment confirmation and enrolment activation must be handled by a verified server-side Paystack webhook in a later phase. A browser redirect is not proof of payment.
- No live credentials, database instances, or third-party resources are created by this repository change.

## Core data model

The SQL migration in `docs/database/001_core_schema.sql` establishes profiles, programmes, courses, modules, lessons, enrolments, and lesson progress. Authentication-provider user IDs are stored as text so the schema is not coupled to one provider's UUID implementation.

## Authorization rules

| Capability | Student | Instructor | Super admin |
|---|---:|---:|---:|
| Browse published programmes/courses | Yes | Yes | Yes |
| View own profile | Yes | Yes | Yes |
| Update own basic profile | Yes | Yes | Yes |
| View own enrolments/progress | Yes | No | Yes |
| View assigned teaching courses | No | Yes | Yes |
| Manage assigned course content | No | Yes | Yes |
| Manage all programmes/courses | No | No | Yes |
| Assign instructor role | No | No | Yes |
| Grant/revoke super-admin | No | No | Controlled owner operation |

Instructors must be explicitly assigned to courses before managing them. Students may access lesson content only when an active enrolment exists, subject to the course's publication state.

## Required server-side request flow

1. Validate the session with the selected auth provider.
2. Load the user's profile from PostgreSQL using the verified provider subject.
3. Reject requests without a profile or with a disabled account.
4. Check the required role and resource relationship on the server.
5. Validate and normalize all request input.
6. Perform the database operation using least-privilege credentials.
7. Record sensitive role, enrolment, grading, payment, and content changes in an audit log.

## Phase 2 completion gates

- [x] Choose and document the authentication provider (Neon Managed Auth).
- [ ] Configure development database credentials outside Git.
- [ ] Apply the SQL migration to a dedicated development database.
- [ ] Implement sign-up, sign-in, sign-out, password recovery, and session validation.
- [ ] Implement server-side role guards and course-assignment checks.
- [ ] Add tests proving students cannot call instructor/admin operations.
- [ ] Add tests proving instructors cannot manage unassigned courses.
- [ ] Run typecheck, lint, and production build in CI.

Do not mark a gate complete until it has been executed and its result recorded.
