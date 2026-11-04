"""Multi-horizon outcomes (Phase 5): short / medium / daily + peak multiple."""

from __future__ import annotations

import time
from typing import Any

from dex_fetch import fetch_token
from peak_store import get_peak, load_peaks, set_peak

DEFAULT_HORIZONS = {
    "short": {"after_seconds": 30, "target_mult": 2.0},
    "medium": {"after_seconds": 3600, "target_mult": 3.0},
    "daily": {"after_seconds": 86400, "target_mult": 20.0},
}


def parse_outcomes_cfg(cfg: dict[str, Any] | None) -> dict[str, Any]:
    raw = (cfg or {}).get("outcomes") or {}
    horizons: dict[str, dict[str, float]] = {}
    for name, defaults in DEFAULT_HORIZONS.items():
        block = raw.get(name) if isinstance(raw.get(name), dict) else {}
        after = block.get("after_seconds")
        target = block.get("target_mult")
        if name == "short":
            if after is None and "resolve_after_seconds" in raw:
                after = raw["resolve_after_seconds"]
            if target is None and "target_mult" in raw and not isinstance(raw.get("short"), dict):
                target = raw["target_mult"]
        horizons[name] = {
            "after_seconds": float(after if after is not None else defaults["after_seconds"]),
            "target_mult": float(target if target is not None else defaults["target_mult"]),
        }
    return {
        "horizons": horizons,
        "track_peak": bool(raw.get("track_peak", True)),
        "peak_poll_seconds": int(raw.get("peak_poll_seconds", 120)),
    }


def _loser_bucket(mult: float) -> str:
    if mult <= 0.35:
        return "rug"
    if mult <= 0.55:
        return "dead"
    return "trash"


def _horizon_status(mult: float, target: float, *, daily: bool = False) -> str:
    if daily and mult >= target:
        return "20x+"
    if mult >= 10:
        return "10x+"
    if mult >= 5:
        return "5x"
    if mult >= target:
        if target >= 3:
            return "3x" if target <= 3 else f"{int(target)}x"
        return "2x"
    return _loser_bucket(mult)


def suggest_training_label(alert: dict[str, Any]) -> tuple[str | None, str]:
    """Prefer daily 20x / medium 3x for auto-labels (north star)."""
    outcomes = alert.get("outcomes") or {}
    peak = float(alert.get("peak_mult") or 0)
    daily = outcomes.get("daily") or {}
    medium = outcomes.get("medium") or {}
    short = outcomes.get("short") or {}

    d_st = daily.get("status")
    m_st = medium.get("status")
    d_mult = float(daily.get("mult") or 0)
    m_mult = float(medium.get("mult") or 0)

    if peak >= 20 or d_st == "20x+" or (d_st != "pending" and d_mult >= 20):
        return "good", "peak/daily 20x+"
    if m_st in ("3x", "5x", "10x+", "20x+") or m_mult >= 3 or peak >= 3:
        if m_st != "pending" or peak >= 3:
            return "good", "medium/peak 3x+"
    if short.get("status") in ("2x", "5x", "10x+"):
        return "good", "short 2x+"

    if m_st in ("trash", "rug", "dead") and m_st != "pending":
        if peak < 3 and m_mult < 3:
            return "bad", "medium window miss 3x"
    if d_st in ("trash", "rug", "dead") and d_st != "pending":
        if peak < 20 and d_mult < 20:
            return "bad", "daily window miss 20x"
    if m_st == "pending" or d_st == "pending":
        return None, "horizon pending"
    return None, "waiting"


def attach_outcome(
    alert: dict[str, Any],
    settings: dict[str, Any] | None = None,
    *,
    peak_cache: dict[str, float] | None = None,
    price_cache: dict[str, dict] | None = None,
) -> None:
    mint = alert.get("mint")
    if not mint:
        alert["outcome"] = "—"
        alert["outcome_mult"] = None
        alert["outcomes"] = {}
        alert.pop("outcome_resolve_in", None)
        return

    cfg = parse_outcomes_cfg(settings)
    horizons: dict[str, dict[str, float]] = cfg["horizons"]
    track_peak = cfg["track_peak"]
    age = max(0.0, time.time() - float(alert.get("ts") or 0))
    alert_ts = float(alert.get("ts") or 0)

    at_dex = alert.get("dex") or {}
    base = at_dex.get("price_usd") or at_dex.get("market_cap_usd")

    needs_price = track_peak or any(age >= h["after_seconds"] for h in horizons.values())
    cur_mult: float | None = None
    now_snap: dict | None = None

    if needs_price and base:
        mint_s = str(mint)
        if price_cache is not None and mint_s in price_cache:
            now_snap = price_cache[mint_s]
        else:
            now_snap = fetch_token(mint_s)
            if price_cache is not None and now_snap:
                price_cache[mint_s] = now_snap
        if now_snap:
            cur = now_snap.get("price_usd") or now_snap.get("market_cap_usd")
            if cur:
                cur_mult = float(cur) / float(base)
                alert["dex_now"] = now_snap

    peak = get_peak(str(mint), alert_ts, cache=peak_cache)
    if cur_mult is not None and track_peak:
        peak = set_peak(str(mint), alert_ts, cur_mult, cache=peak_cache)
    alert["peak_mult"] = round(peak, 2) if peak else None

    if not base:
        for name in horizons:
            alert.setdefault("outcomes", {})[name] = {"status": "trash", "mult": None}
        alert["outcome"] = "trash"
        alert["outcome_mult"] = None
        return

    out_h: dict[str, Any] = {}
    for name, h in horizons.items():
        after = float(h["after_seconds"])
        target = float(h["target_mult"])
        if age < after:
            out_h[name] = {
                "status": "pending",
                "mult": round(cur_mult, 2) if cur_mult is not None else None,
                "resolve_in": max(1, int(after - age)),
            }
            continue
        if cur_mult is None:
            out_h[name] = {"status": "trash", "mult": None}
            continue
        use_mult = max(cur_mult, peak) if track_peak and peak else cur_mult
        out_h[name] = {
            "status": _horizon_status(use_mult, target, daily=(name == "daily")),
            "mult": round(use_mult, 2),
        }

    alert["outcomes"] = out_h
    short = out_h.get("short") or {}
    alert["outcome"] = short.get("status", "pending")
    alert["outcome_mult"] = short.get("mult")
    if short.get("status") == "pending":
        alert["outcome_resolve_in"] = short.get("resolve_in")
    else:
        alert.pop("outcome_resolve_in", None)


def attach_outcomes_batch(alerts: list[dict], settings: dict[str, Any] | None) -> None:
    """One Dex fetch per mint when attaching many alerts."""
    parsed = parse_outcomes_cfg(settings)
    peak_cache = load_peaks() if parsed.get("track_peak") else {}
    price_cache: dict[str, dict] = {}
    for a in alerts:
        attach_outcome(a, settings=settings, peak_cache=peak_cache, price_cache=price_cache)
    if parsed.get("track_peak") and peak_cache:
        from peak_store import flush_peaks

        flush_peaks(peak_cache)


def coin_of_the_day(alerts: list[dict], settings: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Best peak / daily outcome among today's mint alerts."""
    attach_outcomes_batch(alerts, settings)
    best: dict[str, Any] | None = None
    best_peak = 0.0
    for a in alerts:
        if not a.get("mint"):
            continue
        peak = float(a.get("peak_mult") or 0)
        daily = (a.get("outcomes") or {}).get("daily") or {}
        d_mult = float(daily.get("mult") or 0)
        score = max(peak, d_mult)
        if score > best_peak:
            best_peak = score
            best = {
                "mint": a.get("mint"),
                "symbol": a.get("symbol"),
                "peak_mult": a.get("peak_mult"),
                "daily": daily,
                "medium": (a.get("outcomes") or {}).get("medium"),
                "ts": a.get("ts"),
                "kind": a.get("kind"),
            }
    return best


def outcome_bucket(mult: float) -> str:
    if mult >= 20:
        return "20x+"
    if mult >= 3:
        return "3x"
    if mult >= 2:
        return "2x"
    return _loser_bucket(mult)
