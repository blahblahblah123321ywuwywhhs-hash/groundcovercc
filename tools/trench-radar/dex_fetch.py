"""Dexscreener public API — liquidity, price, txns for gating + outcomes."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request
from typing import Any

_CACHE: dict[str, tuple[float, dict[str, Any]]] = {}
_CACHE_TTL = 120.0


def _tx_total(pair: dict[str, Any]) -> int:
    txns = pair.get("txns") or {}
    total = 0
    for window in ("m5", "h1", "h6", "h24"):
        w = txns.get(window) or {}
        total += int(w.get("buys") or 0) + int(w.get("sells") or 0)
    return total


def fetch_token(mint: str, chain: str = "solana") -> dict[str, Any] | None:
    mint = mint.strip()
    if not mint:
        return None
    now = time.time()
    hit = _CACHE.get(mint)
    if hit and now - hit[0] < _CACHE_TTL:
        return hit[1]

    url = f"https://api.dexscreener.com/latest/dex/tokens/{mint}"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "TrenchRadar/1.0"})
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode())
    except (urllib.error.URLError, json.JSONDecodeError, TimeoutError):
        return None

    pairs = data.get("pairs") or []
    if not pairs:
        return None
    best = max(
        pairs,
        key=lambda p: float((p.get("liquidity") or {}).get("usd") or 0),
    )
    liq = float((best.get("liquidity") or {}).get("usd") or 0)
    vol = float((best.get("volume") or {}).get("h24") or 0)
    pc = best.get("priceChange") or {}
    created = best.get("pairCreatedAt")
    age_hours = None
    if created:
        try:
            age_hours = max(0.0, (now * 1000 - float(created)) / 3_600_000)
        except (TypeError, ValueError):
            pass
    price_usd = float(best.get("priceUsd") or 0) or None
    mcap = best.get("marketCap") or best.get("fdv")
    mcap_f = float(mcap) if mcap is not None else None
    tx_total = _tx_total(best)
    h24 = (best.get("txns") or {}).get("h24") or {}
    tx_h24 = int(h24.get("buys") or 0) + int(h24.get("sells") or 0)
    snap = {
        "mint": mint,
        "chain": best.get("chainId") or chain,
        "symbol": best.get("baseToken", {}).get("symbol"),
        "name": best.get("baseToken", {}).get("name"),
        "price_usd": price_usd,
        "market_cap_usd": mcap_f,
        "liquidity_usd": liq,
        "volume_h24_usd": vol,
        "txns_total": tx_total,
        "txns_h24": tx_h24,
        "price_change_h24_pct": float(pc.get("h24") or 0),
        "pair_url": best.get("url"),
        "pair_created_at": created,
        "age_hours_at_fetch": age_hours,
        "fetched_at": now,
    }
    _CACHE[mint] = (now, snap)
    return snap


def passes_discover_gate(snap: dict[str, Any] | None, discover: dict[str, Any]) -> tuple[bool, str]:
    """Axiom Discover–style minimum activity before opening tabs."""
    if not snap:
        return False, "no Dex pair yet (0 tx — tabs skipped)"
    min_tx = int(discover.get("min_txns", 1))
    tx = int(snap.get("txns_total") or 0)
    if tx < min_tx:
        return False, f"txns={tx} (need ≥{min_tx})"
    min_liq = float(discover.get("min_liquidity_usd", 0))
    liq = float(snap.get("liquidity_usd") or 0)
    if min_liq > 0 and liq < min_liq:
        return False, f"liquidity ${liq:.0f} (need ≥${min_liq:.0f})"
    return True, "ok"
