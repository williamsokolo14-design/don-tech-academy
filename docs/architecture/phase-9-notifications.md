# Phase 9 — Notifications and announcements

## Included
- PostgreSQL schema for private per-user notifications and role-audience announcements.
- Authenticated API to list a user's notifications and mark an owned notification read.
- Super-admin API to publish announcements to all users, students, or instructors.
- Announcement publishing fans out notifications to currently active profiles in the selected audience.
- All notification reads and updates are scoped to the authenticated profile.

## Operational boundaries
- Apply `006_notifications.sql` after migrations 001 and 002 (and after earlier numbered migrations).
- This phase does not configure email, SMS, push notifications, or a background queue.
- Announcement fan-out is synchronous; large academies should move it to a durable background worker.
- No live database migration or runtime test has been performed in this repository workflow.
