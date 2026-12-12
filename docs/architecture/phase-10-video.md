# Phase 10 — Video hosting and playback

## Provider and security model

DON TECH ACADEMY uses Cloudflare Stream for hosted lesson videos. Video binaries are not stored in PostgreSQL. The database stores the Cloudflare Stream video UID in `lessons.video_asset_id`.

The Cloudflare account ID and API token are server-only environment variables:

- `CLOUDFLARE_STREAM_ACCOUNT_ID`
- `CLOUDFLARE_STREAM_API_TOKEN`
- `CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN`

Never prefix these values with `NEXT_PUBLIC_`, commit real credentials, or send them to the browser.

## Implemented

- Server-side Cloudflare Stream helper creates direct-upload URLs with signed playback required.
- Authenticated super-admin endpoint `POST /api/admin/videos/upload` creates a one-time direct-upload URL. Request body: `{ "name": "Lesson video", "maxDurationSeconds": 3600 }`.
- The endpoint returns `videoAssetId` and `uploadUrl`. The upload URL is a temporary capability: use it promptly, do not log it, and do not share it.
- The lesson page checks the student's access to the published lesson and active/completed enrolment (or preview status) before rendering playback.
- The lesson page requests a signed playback token server-side and embeds the Cloudflare Stream iframe. Token issuance fails closed to a video-unavailable message.
- Video provider credentials remain on the server.

## Upload workflow

1. Configure the three Cloudflare variables in the deployment environment.
2. As a signed-in super-admin, POST to `/api/admin/videos/upload` with a video name and allowed maximum duration.
3. Upload the video file directly to the returned Cloudflare `uploadUrl` using the upload method and multipart/form-data fields specified by Cloudflare Stream's direct creator upload documentation.
4. Store the returned `videoAssetId` in the lesson's `video_asset_id` field.
5. Wait until Cloudflare has processed the video before publishing the lesson.

The temporary upload URL must only be given to an authenticated administrator. Do not proxy large video files through the Next.js application server.

## Not yet verified / remaining work

- No Cloudflare account has been connected or configured for this repository.
- No real upload, processing, signed playback, or playback on a deployed domain has been tested.
- The current curriculum editor still accepts a video asset ID manually; a polished in-dashboard upload control and asset ownership/processing status checks remain to be built.
- The lesson page currently renders a signed iframe on the server. Token expiry and refresh during a very long viewing session have not been tested.
- Lesson progress is still explicitly reported by the learner; video watch events are not treated as proof of completion.
- No database migration is required for the current UID storage because `lessons.video_asset_id` already exists.

## Operational checks before launch

- Set a least-privilege Cloudflare API token with Stream permissions only.
- Keep upload URLs private and short-lived.
- Confirm Cloudflare account upload limits, allowed formats, and size limits.
- Test that an unauthenticated user and a non-admin receive 401/403 from the upload endpoint.
- Test that a student cannot obtain a playback token for an unpublished lesson or a lesson without preview access/enrolment.
- Test signed playback after token expiry.
