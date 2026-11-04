"""Peak price multiple since alert — persisted for Phase 5."""

from __future__ import annotations

import json
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PEAKS_PATH = ROOT / "peaks.jsonl"
_lock = threading.Lock()


def peak_key(mint: str, alert_ts: float) -> str:
    return f"{mint}:{int(alert_ts)}"


def load_peaks() -> dict[str, float]:
    if not PEAKS_PATH.exists():
        return {}
    out: dict[str, float] = {}
    for line in PEAKS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            row = json.loads(line)
            k = row.get("key")
            p = row.get("peak_mult")
            if isinstance(k, str) and p is not None:
                out[k] = max(out.get(k, 0.0), float(p))
        except (json.JSONDecodeError, TypeError, ValueError):
            continue
    return out


def get_peak(mint: str, alert_ts: float, cache: dict[str, float] | None = None) -> float:
    k = peak_key(mint, alert_ts)
    if cache is not None:
        return float(cache.get(k, 0.0))
    return float(load_peaks().get(k, 0.0))


def set_peak(mint: str, alert_ts: float, peak_mult: float, cache: dict[str, float] | None = None) -> float:
    k = peak_key(mint, alert_ts)
    prev = get_peak(mint, alert_ts, cache=cache)
    new = max(prev, peak_mult)
    if cache is not None:
        cache[k] = new
        return new
    with _lock:
        peaks = load_peaks()
        peaks[k] = max(peaks.get(k, 0.0), peak_mult)
        _write_peaks(peaks)
    return new


def flush_peaks(cache: dict[str, float]) -> None:
    with _lock:
        merged = load_peaks()
        merged.update(cache)
        _write_peaks(merged)


def _write_peaks(peaks: dict[str, float]) -> None:
    PEAKS_PATH.write_text(
        "\n".join(json.dumps({"key": key, "peak_mult": val}) for key, val in sorted(peaks.items()))
        + ("\n" if peaks else ""),
        encoding="utf-8",
    )
