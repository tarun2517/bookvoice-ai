# BookVoice AI Architecture

BookVoice AI is built as a SaaS-ready monorepo with a free local runtime first. The current implementation runs without paid APIs: PDFs are stored on disk, metadata is stored in SQLite through Prisma, chapters are detected with a rule-based parser, and audio jobs are processed by a Python TTS worker with Edge neural voice support plus offline Windows voice fallback. The same service boundaries support Postgres, object storage, Redis queues, Clerk/Auth.js, and premium voice providers later.

```mermaid
flowchart LR
  U["Student"] --> UI["Next.js App Router UI"]
  UI --> API["Next.js API Routes"]
  API --> DB[("Prisma DB: SQLite now, Postgres later")]
  API --> FS["Local Storage now, S3/R2/Supabase later"]
  API --> Q["AudioJob table now, Redis/BullMQ later"]
  Q --> W["Python Worker"]
  W --> TTS["Edge TTS + local Windows voices now, Kokoro/Coqui/ElevenLabs later"]
  W --> FS
  UI --> DL["Authenticated Download Route"]
  DL --> FS
```

## Core Workflow

1. User uploads a PDF from `/upload` or `/dashboard`.
2. API validates MIME, extension, size, and rate limits the request.
3. PDF text is extracted with `pdf-parse`.
4. Chapter detection combines chapter heading patterns with size-based fallback.
5. Book and chapter records are created in Prisma.
6. User selects chapters in the book workspace.
7. Audio request creates an `AudioJob` and `AudioJobChapter` records.
8. Python worker claims the job, generates local audio, stores files, and marks progress.
9. UI polls job status and exposes authenticated downloads.

## Live Reading Mode

`/books/:bookId/read/:chapterId` adds a Chrome-first synced reader. It uses the Web Speech API for live narration, word boundary events for active-word highlighting, sentence offsets for next/previous sentence controls, and smooth scroll-to-active-word behavior. This avoids regenerating chapter audio for reading mode and keeps the stored audiobook workflow intact.

## Database Entities

The Prisma model includes:

- `User`, `UserSettings`
- `Book`, `Chapter`
- `AudioJob`, `AudioJobChapter`, `AudioFile`
- `ReadingProgress`, `Bookmark`
- `Subscription`, `UsageMetric`

Indexes are placed around user library reads, job queues, duplicate upload detection, and per-book chapter ordering.

## API Contracts

### Upload Book

`POST /api/books/upload`

Request: `multipart/form-data` with `file`.

Response:

```json
{ "bookId": "cm...", "duplicate": false }
```

### List/Edit Chapters

`GET /api/books/:bookId/chapters`

Response:

```json
{ "book": { "id": "cm...", "title": "Book", "chapters": [] } }
```

`PATCH /api/books/:bookId/chapters`

```json
{ "chapters": [{ "id": "cm...", "title": "Chapter 1", "text": "..." }] }
```

### Generate Audio

`POST /api/books/:bookId/audio`

```json
{ "chapterIds": ["cm..."], "voiceId": "en-US-JennyNeural", "speed": 1 }
```

Response:

```json
{ "jobId": "cm...", "status": "QUEUED" }
```

### Job Status

`GET /api/audio/jobs/:jobId`

Response includes job progress, selected chapters, and generated files.

### Download

`GET /api/audio/files/:audioFileId/download`

Returns an authenticated audio stream. In cloud mode, replace this with short-lived signed URLs.

## Future Scaling Plan

- Replace SQLite with Neon or Supabase Postgres by changing `DATABASE_URL`.
- Replace local storage service with R2/S3/Supabase Storage adapter.
- Replace `AudioJob` polling with Redis/BullMQ or Celery.
- Add SSE/WebSocket progress updates from job events.
- Add OCR path in the worker with PyMuPDF/pdfplumber plus Tesseract for scanned books.
- Add premium TTS providers behind the same `LocalTtsEngine` interface.
- Add Clerk/Auth.js in `src/server/services/auth.ts`.
- Add quotas in `UsageMetric` and subscription guards in audio generation.

## Security Checklist

- Auth guard on every user-owned route.
- Upload extension, MIME, size, and duplicate hash validation.
- Per-user database scoping.
- Download route validates audio ownership.
- Rate limiting hook included.
- Production should add virus scanning, PDF sandboxing, CSP headers, Sentry, and structured logs.

## Deployment Notes

Free local testing:

```bash
npm.cmd install
copy .env.example .env
npm.cmd run db:push
pip install -r worker/requirements.txt
npm.cmd run dev
```

Vercel can host the Next.js app, but local filesystem audio is not durable there. For deployment, use Postgres plus object storage. Run the worker on Render/Railway/Fly.io free tier or a small VPS. The code is structured so that the Next app remains stateless once storage and queue adapters are swapped.
