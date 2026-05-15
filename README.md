# BookVoice AI

Premium student-focused web app for converting uploaded PDF books into chapter-wise audio learning content.

## Free Local Stack

- Next.js 15, React, TypeScript, TailwindCSS, Framer Motion
- Prisma with SQLite for local testing
- Local filesystem storage
- Python worker with Edge TTS support plus offline Windows female/male voice fallback
- Upgrade-ready adapters for Postgres, object storage, queues, auth, and premium TTS
- Chrome live reading mode with Web Speech API word highlighting

## Run Locally

```bash
npm.cmd install
copy .env.example .env
npm.cmd run db:push
pip install -r worker/requirements.txt
npm.cmd run dev
```

Open `http://localhost:3000`.

## Important

The default voice mode prefers free neural Edge voices and falls back to installed local voices such as Microsoft Zira on Windows. For human audiobook-grade narration at scale, add a premium provider later behind the worker TTS interface.

Architecture details live in `docs/ARCHITECTURE.md`.

Deployment details live in `docs/DEPLOYMENT.md`.
