# Private downloadable course resources

Course documents are stored in a private S3-compatible bucket. PostgreSQL stores metadata and the private object key, never the file bytes or storage credentials.

## Configuration

Set these server-side environment variables:

- `STORAGE_ENDPOINT`: S3-compatible endpoint, for example the provider's account endpoint.
- `STORAGE_REGION`: provider region; use `auto` where the provider requires it.
- `STORAGE_BUCKET`: private bucket name.
- `STORAGE_ACCESS_KEY`: least-privilege access key.
- `STORAGE_SECRET_KEY`: matching secret key.

The app signs upload and download requests server-side. Never expose credentials through `NEXT_PUBLIC_*`, commit them, or return them to the browser.

## Upload behavior

- Only super-admins and instructors assigned to the course can initialize an upload.
- Allowed file types: PDF, plain text, Markdown, CSV, ZIP, PNG/JPEG, and common Word, Excel, and PowerPoint formats.
- Maximum file size is 50 MB.
- The browser receives a short-lived signed PUT URL and uploads directly to object storage.
- The server verifies the stored object's byte size and content type before marking the resource ready.
- Unverified or pending resources are not downloadable.
- Resource records can be marked as public preview or enrolment-only.

The upload endpoint stores a pending metadata record before the browser transfers the file. If the browser closes or the upload fails, that pending record may remain and should be cleaned up by an administrative maintenance task.

## Download behavior

- Course pages list only ready resources.
- Public preview resources can be downloaded without an account.
- Non-preview resources require a valid student profile and active/completed enrolment in the published course.
- The download endpoint returns a short-lived signed GET redirect.
- Storage objects must remain private; do not enable public bucket listing or public object access.

## Storage CORS

Configure the bucket CORS policy to allow the academy's staging and production origins to issue browser PUT requests with the `Content-Type` header. Allow GET only if the provider requires browser-side retrieval; the current signed download flow redirects to a signed object URL.

## Before launch

- Configure lifecycle rules for abandoned pending uploads and archived resources.
- Confirm provider encryption-at-rest and backup/versioning options.
- Test allowed and rejected MIME types, oversized files, signed URL expiry, cross-origin uploads, and enrolment access denial.
- Decide retention and deletion policy for learner-submitted materials.
