"""Load .env + secrets.local.env (secrets override)."""

from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ENV_PATH = ROOT / ".env"
SECRETS_PATH = ROOT / "secrets.local.env"


def _apply_dotenv(path: Path, *, override: bool) -> None:
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        key = k.strip()
        val = v.strip().strip('"').strip("'")
        if override or key not in os.environ or not os.environ.get(key):
            if val:
                os.environ[key] = val


def load_local_env() -> None:
    _apply_dotenv(ENV_PATH, override=False)
    _apply_dotenv(SECRETS_PATH, override=True)


def secrets_file_hint() -> str:
    return str(SECRETS_PATH)
