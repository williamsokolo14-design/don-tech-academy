# Profile provisioning and role administration

## Identity mapping

The trusted server session is the source of identity. Use the immutable provider subject (session.user.id) as profiles.auth_subject. Do not use an email address as the permanent identity key because email addresses can change.

After Neon Auth registration succeeds, the application must provision or reconcile a profile on the server:

1. Read the authenticated session with the Neon Auth server SDK.
2. Validate that the provider supplies a subject and a verified email address according to the academy's account policy.
3. Upsert a profile by auth_subject, copying only permitted identity fields such as email and display name.
4. On conflict, update permitted profile fields only. Never overwrite role or is_active from auth metadata or client input.
5. If no profile can be provisioned, deny dashboard and LMS access and record a safe diagnostic event.

## Role boundaries

- Public sign-up always results in student.
- instructor is granted only through a server action/API requiring a current active super_admin profile.
- super_admin is not grantable through ordinary UI. Initial owner bootstrap must be a deliberate one-time database operation by the project owner, followed by removal of the bootstrap mechanism.
- Role changes must be written to audit_events with actor, target, old role, new role, reason, and request identifier.
- Disabled profiles are denied even if the identity provider session is valid.

## Required server authorization helper

Every protected server page, route handler, server action, and data-access function must call a shared authorization layer that obtains the session server-side, loads the profile using auth_subject, checks is_active, checks the required role, and checks resource ownership or instructor assignment where applicable.

Middleware is only a navigation/session convenience. It is not a substitute for resource-level authorization.

## Current implementation boundary

The repository currently includes Neon Auth client/server integration, public login and registration screens, server-side session lookup, database-backed profile provisioning by immutable auth subject, active-profile checks, shared page/API role authorization helpers, and instructor course-assignment checks. Public provisioning creates student profiles only, preserves existing role and active status on conflict, and now rejects sessions whose email is not verified. These code paths still require automated and live integration tests before they can be considered production-verified. Review role-management routes and audit-event coverage separately; do not infer their completeness from the shared authorization helpers.
