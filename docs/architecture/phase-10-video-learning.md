# Phase 10 — Cloudflare Stream video integration

## Implemented in code

- Server-only Cloudflare Stream API helper in `src/lib/video/cloudflare-stream.ts`.
- Super-admin-only direct upload preparation endpoint at `POST /api/admin/videos/upload`.
- Existing lesson-specific upload endpoint at `POST /api/admin/lessons/:lessonId/video-upload`, which stores the resulting UID in `lessons.video_asset_id`.
- Curriculum editor now provides a browser file picker, direct upload to Cloudflare, upload progress, and automatic population of the video asset ID for a new lesson.
- Lesson page issues a signed playback token server-side and embeds Cloudflare's iframe when the environment is configured.
- Student access is checked against published lesson/course status and preview or active/completed enrolment.

## Required environment

- `VIDEO_PROVIDER=cloudflare_stream`
- `CLOUDFLARE_STREAM_ACCOUNT_ID`
- `CLOUDFLARE_STREAM_API_TOKEN`
- `CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN`

Use a least-privilege Cloudflare API token with Stream permissions. Never expose it through a `NEXT_PUBLIC_*` variable or commit it. The customer subdomain value should be the account's Stream customer subdomain without the `customer-` prefix.

## Upload workflow

1. Configure the variables in the deployment environment.
2. Open the admin curriculum editor and select a video file.
3. Choose **Upload to Cloudflare Stream** and wait for the upload to finish.
4. The resulting video UID is placed in the lesson's video asset field.
5. Save the lesson. Cloudflare may still be processing the video; wait for processing before publishing.
6. Test playback with an enrolled student account and a preview lesson.

The temporary upload URL is a bearer capability. Keep it private and do not log or share it. The current browser upload uses Cloudflare's direct-upload form flow; very large files may require a resumable TUS upload workflow, which is not yet implemented.

## Not yet verified / remaining work

- No Cloudflare account is connected or configured for this repository.
- No real upload, processing, signed playback, or deployed-domain playback has been tested.
- Upload progress reflects transfer progress, not Cloudflare processing completion.
- The admin upload UI is integrated with lesson creation; the separate lesson-specific upload API remains available for future edit-existing-lesson support.
- Playback token expiry/refresh during long sessions has not been tested.
- Lesson progress is learner-reported; video watch events are not currently proof of completion.
- No live database migration or production build test has been run.
