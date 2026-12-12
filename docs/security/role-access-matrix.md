# Role access and security requirements

## Role assignment

- Public registration creates a student profile only.
- A client request must never be able to set `role`, `is_active`, or privileged account flags.
- Instructor promotion requires an authenticated super-admin and a server-side authorization check.
- Super-admin assignment is a controlled owner operation; do not expose it in ordinary profile editing.
- Every role change must record actor, target, previous role, new role, timestamp, and reason.

## Resource ownership

- Students can read and update only their own profile and learning progress.
- Students can read course content only when the course is published and they have an active or completed enrolment, except explicitly published preview lessons.
- Instructors can create and edit content only for courses present in `course_instructors`.
- Instructors cannot assign themselves to courses, alter enrolments, grant roles, or view unrelated student records.
- Super-admins can administer platform resources. Sensitive actions must be audited.

## Input and session requirements

- Validate all request bodies on the server; reject unknown privileged fields.
- Treat email addresses as identifiers only after provider verification.
- Use secure, HTTP-only, same-site cookies when supported by the selected auth provider.
- Rotate/revoke sessions on password reset, account disablement, and security-sensitive changes.
- Apply rate limits to authentication, password recovery, invitation, and payment endpoints.
- Never log passwords, access tokens, session cookies, payment secrets, or full payment card data.

## Minimum authorization tests

1. Anonymous user cannot access any dashboard API.
2. Student cannot call instructor or super-admin endpoints.
3. Instructor cannot edit a course without an explicit course assignment.
4. Student A cannot read Student B's profile, enrolment, or progress.
5. Student cannot activate an enrolment by editing a request or browser state.
6. Instructor cannot promote an account or grant themselves super-admin.
7. Disabled accounts are denied even when a valid session remains.
