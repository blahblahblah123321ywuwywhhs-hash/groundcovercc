"""Price multiple since alert — trench-fast labels (most coins die in ~30s)."""

from __future__ import annotations

import time
from typing import Any

from dex_fetch import fetch_token

DEFAULT_OUTCOMES = {
    "resolve_after_seconds": 30,
    "target_mult": 2.0,
}


def outcome_settings(cfg: dict[str, Any] | None) -> dict[str, Any]:
    raw = (cfg or {}).get("outcomes") or {}
    out = dict(DEFAULT_OUTCOMES)
    if "resolve_after_seconds" in raw:
        out["resolve_after_seconds"] = float(raw["resolve_after_seconds"])
    if "target_mult" in raw:
        out["target_mult"] = float(raw["target_mult"])
    return out


def _winner_bucket(mult: float, target: float) -> str:
    if mult >= 10:
        return "10x+"
    if mult >= 5:
        return "5x"
    if mult >= target:
        return "2x"
    return "trash"


def _loser_bucket(mult: float) -> str:
    if mult <= 0.35:
        return "rug"
    if mult <= 0.55:
        return "dead"
    return "trash"


def attach_outcome(
    alert: dict[str, Any],
    settings: dict[str, Any] | None = None,
) -> None:
    """Resolve after a short window; sub-target multiples → trash/rug/dead."""
    mint = alert.get("mint")
    if not mint:
        alert["outcome"] = "—"
        alert["outcome_mult"] = None
        alert.pop("outcome_resolve_in", None)
        return

    cfg = outcome_settings(settings)
    resolve_after = float(cfg["resolve_after_seconds"])
    target = float(cfg["target_mult"])
    age = max(0.0, time.time() - float(alert.get("ts") or 0))

    if age < resolve_after:
        alert["outcome"] = "pending"
        alert["outcome_mult"] = None
        alert["outcome_resolve_in"] = max(1, int(resolve_after - age))
        alert.pop("dex_now", None)
        return

    alert.pop("outcome_resolve_in", None)
    at_dex = alert.get("dex") or {}
    base = at_dex.get("price_usd") or at_dex.get("market_cap_usd")
    if not base:
        alert["outcome"] = "trash"
        alert["outcome_mult"] = None
        return

    now = fetch_token(str(mint))
    if not now:
        alert["outcome"] = "trash"
        alert["outcome_mult"] = None
        return
    cur = now.get("price_usd") or now.get("market_cap_usd")
    if not cur:
        alert["outcome"] = "trash"
        alert["outcome_mult"] = None
        return

    mult = float(cur) / float(base)
    alert["outcome_mult"] = round(mult, 2)
    alert["dex_now"] = now
    if mult >= target:
        alert["outcome"] = _winner_bucket(mult, target)
    else:
        alert["outcome"] = _loser_bucket(mult)


def outcome_bucket(mult: float) -> str:
    """Legacy helper for training scripts (no time window)."""
    if mult >= 2:
        return _winner_bucket(mult, 2.0)
    return _loser_bucket(mult)
