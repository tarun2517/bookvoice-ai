# Deployment Plan

## Architecture Decision

This project is not a pure Vercel serverless app. The working local product depends on:

- Prisma SQLite writes
- persistent uploaded PDF/audio files
- a Python worker launched from the Node API
- long-running audio generation work

Vercel Functions are not the right runtime for those pieces. The production-safe feature-parity deployment is:

- Primary app/backend/worker: Docker host with persistent disk, such as Render, Railway, Fly.io, or Google Cloud Run with mounted storage
- Optional Vercel front door: point a Vercel domain to the backend app once the persistent host URL exists

This preserves all current working features without forcing a broken serverless rewrite.

## Recommended Free/Low-Cost Path

Use Render or Railway with the included Dockerfile.

Required persistent disk mount:

```text
/app/storage
```

Required environment variables:

```bash
NODE_ENV=production
DATABASE_URL=file:/app/storage/data/bookvoice.db
STORAGE_ROOT=/app/storage
AUTH_MODE=local-dev
APP_URL=https://your-production-url
MAX_UPLOAD_MB=80
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=60
PYTHON_WORKER_COMMAND="python3 worker/run_once.py"
```

## Health Check

```text
/api/health
```

The health route verifies database connectivity and storage directory creation.

## Why Not Vercel Only

Vercel can build and serve the Next.js UI, but the current feature set needs persistent writable storage and a Python worker process. A Vercel-only deployment would break audio generation and downloads unless the app is migrated to external storage, external queue, external database, and a separate worker.

## Future Vercel-Native Migration

To make this fully Vercel-native later:

- Replace SQLite with Neon/Supabase Postgres
- Replace local storage with Vercel Blob, R2, S3, or Supabase Storage
- Replace `spawn()` worker with a hosted worker on Railway/Render/Fly or a queue-backed service
- Store file URLs/keys instead of local absolute file paths
- Use signed download URLs
