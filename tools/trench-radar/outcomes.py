"""Price multiple since alert — for dashboard + training hints."""

from __future__ import annotations

from typing import Any

from dex_fetch import fetch_token


def outcome_bucket(mult: float) -> str:
    if mult >= 10:
        return "10x+"
    if mult >= 5:
        return "5x"
    if mult >= 2:
        return "2x"
    if mult >= 1.15:
        return "up"
    if mult <= 0.5:
        return "dead"
    if mult <= 0.85:
        return "down"
    return "flat"


def attach_outcome(alert: dict[str, Any]) -> None:
    mint = alert.get("mint")
    if not mint:
        alert["outcome"] = "—"
        alert["outcome_mult"] = None
        return
    at_dex = alert.get("dex") or {}
    base = at_dex.get("price_usd") or at_dex.get("market_cap_usd")
    if not base:
        alert["outcome"] = "pending"
        alert["outcome_mult"] = None
        return
    now = fetch_token(str(mint))
    if not now:
        alert["outcome"] = "pending"
        alert["outcome_mult"] = None
        return
    cur = now.get("price_usd") or now.get("market_cap_usd")
    if not cur:
        alert["outcome"] = "pending"
        alert["outcome_mult"] = None
        return
    mult = float(cur) / float(base)
    alert["outcome_mult"] = round(mult, 2)
    alert["outcome"] = outcome_bucket(mult)
    alert["dex_now"] = now
