"""When a coin 'dies' (~0) after alert — for dashboard lifespan."""

from __future__ import annotations

import json
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LIFE_PATH = ROOT / "lifetimes.jsonl"
_lock = threading.Lock()

DEAD_MULT = 0.55


def _key(mint: str, alert_ts: float) -> str:
    return f"{mint}:{int(alert_ts)}"


def load_lifetimes() -> dict[str, float]:
    if not LIFE_PATH.exists():
        return {}
    out: dict[str, float] = {}
    for line in LIFE_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            row = json.loads(line)
            k = row.get("key")
            t = row.get("died_at")
            if isinstance(k, str) and t is not None:
                out[k] = float(t)
        except (json.JSONDecodeError, TypeError, ValueError):
            continue
    return out


def get_died_at(mint: str, alert_ts: float, cache: dict[str, float] | None = None) -> float | None:
    k = _key(mint, alert_ts)
    if cache is not None:
        return cache.get(k)
    v = load_lifetimes().get(k)
    return v if v else None


def maybe_mark_dead(
    mint: str,
    alert_ts: float,
    mult: float,
    *,
    cache: dict[str, float] | None = None,
    now: float | None = None,
) -> float | None:
    """Record first time mult drops to dead zone; return died_at if dead."""
    now = now or time.time()
    k = _key(mint, alert_ts)
    existing = get_died_at(mint, alert_ts, cache=cache)
    if existing:
        return existing
    if mult > DEAD_MULT:
        return None
    if cache is not None:
        cache[k] = now
        return now
    with _lock:
        lifetimes = load_lifetimes()
        if k not in lifetimes:
            lifetimes[k] = now
            _write(lifetimes)
        return lifetimes[k]


def flush_lifetimes(cache: dict[str, float]) -> None:
    with _lock:
        merged = load_lifetimes()
        merged.update(cache)
        _write(merged)


def _write(lifetimes: dict[str, float]) -> None:
    LIFE_PATH.write_text(
        "\n".join(json.dumps({"key": k, "died_at": t}) for k, t in sorted(lifetimes.items()))
        + ("\n" if lifetimes else ""),
        encoding="utf-8",
    )


def format_lifetime(alert_ts: float, died_at: float | None, *, now: float | None = None) -> str:
    now = now or time.time()
    if died_at:
        sec = max(0, int(died_at - alert_ts))
        return f"dead @ {_fmt_sec(sec)}"
    sec = max(0, int(now - alert_ts))
    return f"alive {_fmt_sec(sec)}"


def _fmt_sec(sec: int) -> str:
    if sec < 60:
        return f"{sec}s"
    if sec < 3600:
        return f"{sec // 60}m {sec % 60}s"
    return f"{sec // 3600}h {(sec % 3600) // 60}m"
