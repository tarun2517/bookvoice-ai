from __future__ import annotations

import argparse
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv

from .config import database_path, storage_root
from .tts import LocalTtsEngine


def utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


class AudioWorker:
    def __init__(self) -> None:
        load_dotenv()
        self.db_path = database_path()
        self.audio_root = storage_root() / "audio"
        self.tts = LocalTtsEngine()

    def run_once(self, job_id: str | None = None) -> None:
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            job = self._claim_job(conn, job_id)
            if job is None:
                return
            try:
                self._process(conn, job)
            except Exception as exc:
                conn.execute(
                    'UPDATE "AudioJob" SET status = ?, error = ?, updatedAt = ? WHERE id = ?',
                    ("FAILED", str(exc)[:1000], utcnow(), job["id"]),
                )
                conn.commit()

    def _claim_job(self, conn: sqlite3.Connection, job_id: str | None):
        if job_id:
            job = conn.execute('SELECT * FROM "AudioJob" WHERE id = ?', (job_id,)).fetchone()
        else:
            job = conn.execute(
                'SELECT * FROM "AudioJob" WHERE status = ? ORDER BY createdAt ASC LIMIT 1',
                ("QUEUED",),
            ).fetchone()
        if job is None or job["status"] not in ("QUEUED", "FAILED"):
            return None
        conn.execute(
            'UPDATE "AudioJob" SET status = ?, progress = ?, startedAt = ?, updatedAt = ? WHERE id = ?',
            ("PROCESSING", 3, utcnow(), utcnow(), job["id"]),
        )
        conn.commit()
        return conn.execute('SELECT * FROM "AudioJob" WHERE id = ?', (job["id"],)).fetchone()

    def _process(self, conn: sqlite3.Connection, job) -> None:
        chapters = conn.execute(
            """
            SELECT c.* FROM "AudioJobChapter" ajc
            JOIN "Chapter" c ON c.id = ajc.chapterId
            WHERE ajc.jobId = ?
            ORDER BY c.orderIndex ASC
            """,
            (job["id"],),
        ).fetchall()
        total = max(len(chapters), 1)
        self.audio_root.mkdir(parents=True, exist_ok=True)

        for index, chapter in enumerate(chapters, start=1):
            output_stem = self.audio_root / f'{job["bookId"]}-{chapter["id"]}-{job["voiceId"]}'
            audio_path, mime_type = self.tts.synthesize(chapter["text"], output_stem, job["voiceId"], job["speed"])
            size = audio_path.stat().st_size if audio_path.exists() else 0
            conn.execute(
                """
                INSERT INTO "AudioFile" (id, userId, bookId, chapterId, jobId, voiceId, filePath, mimeType, sizeBytes, createdAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f'audio_{job["id"]}_{chapter["id"]}',
                    job["userId"],
                    job["bookId"],
                    chapter["id"],
                    job["id"],
                    job["voiceId"],
                    str(audio_path),
                    mime_type,
                    size,
                    utcnow(),
                ),
            )
            progress = min(95, int(index / total * 95))
            conn.execute('UPDATE "AudioJob" SET progress = ?, updatedAt = ? WHERE id = ?', (progress, utcnow(), job["id"]))
            conn.commit()

        conn.execute(
            'UPDATE "AudioJob" SET status = ?, progress = ?, completedAt = ?, updatedAt = ? WHERE id = ?',
            ("COMPLETED", 100, utcnow(), utcnow(), job["id"]),
        )
        conn.commit()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--job-id", default=None)
    args = parser.parse_args()
    AudioWorker().run_once(args.job_id)


if __name__ == "__main__":
    main()
