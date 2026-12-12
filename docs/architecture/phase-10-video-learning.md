# Phase 10 — Cloudflare Stream video foundation

## Implemented in code
- Server-only Cloudflare Stream API client.
- Super-admin endpoint creates a signed-URL-required direct upload for a lesson.
- The Cloudflare video UID is saved to `lessons.video_asset_id`.
- The upload URL is returned only to an authenticated super-admin.
- Provider credentials remain server-side.

## Required environment
- `VIDEO_PROVIDER=cloudflare_stream`
- `CLOUDFLARE_STREAM_ACCOUNT_ID`
- `CLOUDFLARE_STREAM_API_TOKEN`
- `CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN`

Use a Cloudflare API token with the minimum Stream permissions required. Never expose it through a `NEXT_PUBLIC_*` variable or commit it.

## Not yet implemented or verified
- Admin upload interface and upload progress UI.
- Signed playback token issuance and embedded player.
- Automatic playback telemetry and resume syncing.
- Live Cloudflare API verification.
- Upload size policy, retention and cost controls.
- No live database migration or production build test has been run.
