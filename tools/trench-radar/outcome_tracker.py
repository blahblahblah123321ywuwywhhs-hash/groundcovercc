"""Background peak polling for open alerts (Phase 5)."""

from __future__ import annotations

import threading
import time
from typing import Any

from alert_store import load_alerts, load_radar_config
from dex_fetch import fetch_token
from outcomes import parse_outcomes_cfg
from lifetime_store import flush_lifetimes, load_lifetimes, maybe_mark_dead
from peak_store import flush_peaks, get_peak, load_peaks, set_peak


def tick_peak_updates(cfg: dict[str, Any] | None = None) -> int:
    cfg = cfg or load_radar_config()
    parsed = parse_outcomes_cfg(cfg)
    if not parsed.get("track_peak"):
        return 0
    daily_sec = float(parsed["horizons"]["daily"]["after_seconds"])
    now = time.time()
    peak_cache = load_peaks()
    life_cache = load_lifetimes()
    mints: dict[str, list[dict]] = {}
    for a in load_alerts():
        mint = a.get("mint")
        if not isinstance(mint, str):
            continue
        age = now - float(a.get("ts") or 0)
        if age > daily_sec + 7200:
            continue
        mints.setdefault(mint, []).append(a)

    updated = 0
    for mint, rows in mints.items():
        snap = fetch_token(mint)
        if not snap:
            continue
        cur = snap.get("price_usd") or snap.get("market_cap_usd")
        if not cur:
            continue
        cur_f = float(cur)
        for a in rows:
            base = (a.get("dex") or {}).get("price_usd") or (a.get("dex") or {}).get("market_cap_usd")
            if not base:
                continue
            mult = cur_f / float(base)
            ts = float(a.get("ts") or 0)
            before = get_peak(mint, ts, cache=peak_cache)
            after = set_peak(mint, ts, mult, cache=peak_cache)
            if after > before:
                updated += 1
            maybe_mark_dead(mint, ts, mult, cache=life_cache)
    if updated:
        flush_peaks(peak_cache)
    if life_cache:
        flush_lifetimes(life_cache)
    return updated


def start_outcome_tracker(cfg: dict) -> None:
    parsed = parse_outcomes_cfg(cfg)
    if not parsed.get("track_peak"):
        return
    interval = max(60, int(parsed.get("peak_poll_seconds", 120)))

    def loop() -> None:
        while True:
            try:
                n = tick_peak_updates(cfg)
                if n:
                    print(f"[outcomes] updated peak mult on {n} alert(s)", flush=True)
            except Exception as e:
                print(f"[outcomes] peak tick error: {e}", flush=True)
            time.sleep(interval)

    threading.Thread(target=loop, daemon=True, name="outcome-tracker").start()
    print(f"[outcomes] Phase 5 peaks every {interval}s · horizons short/medium/daily", flush=True)
