# Production Checklist

- Configure real auth with Clerk or Auth.js.
- Move `DATABASE_URL` to Postgres.
- Move storage to Cloudflare R2, Supabase Storage, or S3.
- Add signed URL downloads with short expiry.
- Add Redis queue and a persistent worker process.
- Enable OCR worker path for scanned PDFs.
- Add Sentry and structured JSON logs.
- Add PostHog events for upload started, chapters confirmed, audio generated, and download completed.
- Enforce quotas before upload and audio generation.
- Add malware scanning before parsing public uploads.
- Add Playwright e2e tests for upload, chapter edit, audio generation, and download.
- Add load tests for upload and job polling endpoints.
- Add backup policy for database and object storage.
