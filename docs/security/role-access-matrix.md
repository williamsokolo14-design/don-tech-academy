# Role access and security requirements

## Role assignment

- Public registration creates a student profile only.
- Client requests must never set `role`, `is_active`, or privileged account flags.
- Super-admins can promote active users to instructor or student and disable/enable accounts through the protected user administration screen.
- Super-admin promotion is not available in the user interface; initial or additional super-admin assignment is a controlled owner/database operation.
- User role and account-status changes are written to `audit_events`.
- The user administration API prevents an account from changing its own role or status and protects the last active super-admin.

## Resource ownership

- Students can read and update only their own profile and learning progress.
- Students can read course content only when the course is published and they have an active or completed enrolment, except explicitly published preview lessons.
- Instructors can manage course modules, lessons, publication status, and assessments only for courses present in `course_instructors`.
- Super-admins assign and remove instructors from courses through the course administration screen.
- Instructors cannot assign themselves to courses, alter enrolments, grant roles, or manage unrelated courses.
- Super-admins can administer platform resources. Sensitive actions should be audited.

## Implemented server controls

- `authorizeApi` validates the authenticated profile and allowed role.
- `authorizeCourseApi` adds a course-assignment check for instructor operations.
- Course curriculum endpoints check course assignment before allowing instructors to create modules or lessons.
- User administration endpoints are super-admin-only and reject self-modification.
- Student progress and enrolment APIs bind records to the authenticated profile ID.
- Payment activation is based on verified Paystack server-side transaction data, not the browser redirect.

## Remaining security work before production

- Apply migrations and verify every audit write against the live schema.
- Add rate limiting to authentication, password recovery, upload initialization, and payment endpoints.
- Add CSRF/origin protections appropriate to the auth/session model and verify cookie settings.
- Add automated authorization tests for every route and role combination.
- Review session revocation behavior when an account is disabled.
- Validate upload size/type, Cloudflare processing status, and ownership before lesson publication.
- Conduct a full OWASP review, dependency audit, penetration test, backup/restore test, and privacy review.

## Minimum authorization tests

1. Anonymous user cannot access any dashboard API.
2. Student cannot call instructor or super-admin endpoints.
3. Instructor cannot edit a course without an explicit course assignment.
4. Student A cannot read Student B's profile, enrolment, or progress.
5. Student cannot activate an enrolment by editing a request or browser state.
6. Instructor cannot promote an account or grant themselves super-admin.
7. Disabled accounts are denied even when a valid session remains.
8. The last active super-admin cannot be demoted or disabled.
