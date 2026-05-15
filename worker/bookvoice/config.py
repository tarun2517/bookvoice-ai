from __future__ import annotations

import os
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def database_path() -> Path:
    raw = os.getenv("DATABASE_URL", "file:./dev.db")
    if raw.startswith("file:"):
        value = raw.removeprefix("file:")
        path = Path(value)
        if not path.is_absolute():
            return ROOT / "prisma" / path
        return path
    raise RuntimeError("The local worker currently supports SQLite DATABASE_URL values.")


def storage_root() -> Path:
    return (ROOT / os.getenv("STORAGE_ROOT", "./storage")).resolve()
