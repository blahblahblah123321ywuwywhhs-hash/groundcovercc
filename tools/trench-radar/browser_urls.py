"""Exactly one Axiom + one Dex tab per mint alert."""

from __future__ import annotations

import urllib.parse
from typing import Any


def axiom_token_url(mint: str, actions: dict[str, Any]) -> str:
    tpl = actions.get(
        "axiom_token_url_template",
        "https://axiom.trade/t/{mint}?chain=sol",
    )
    chain = (actions.get("dexscreener") or {}).get("chain", "solana")
    return tpl.format(mint=mint, chain=chain)


def dex_url_for_mint(
    mint: str, actions: dict[str, Any], snap: dict[str, Any] | None = None
) -> str:
    chain = (actions.get("dexscreener") or {}).get("chain", "solana")
    if snap and snap.get("pair_url"):
        return str(snap["pair_url"])
    return f"https://dexscreener.com/{chain}/{mint}"


def mint_alert_urls(
    actions: dict[str, Any],
    mint: str,
    *,
    snap: dict[str, Any] | None = None,
) -> list[str]:
    """Always at most 2 URLs: Axiom token page, then Dex pair page."""
    if not actions.get("open_axiom_token", True):
        ds = actions.get("dexscreener") or {}
        if ds.get("enabled", False):
            return [dex_url_for_mint(mint, actions, snap)]
        return []
    urls = [axiom_token_url(mint, actions)]
    ds = actions.get("dexscreener") or {}
    if ds.get("enabled", False):
        urls.append(dex_url_for_mint(mint, actions, snap))
    return urls[:2]


def alert_urls(
    actions: dict[str, Any],
    *,
    mint: str | None = None,
    search: str | None = None,
    symbol: str | None = None,
    snap: dict[str, Any] | None = None,
) -> list[str]:
    if mint:
        return mint_alert_urls(actions, mint, snap=snap)
    ds = actions.get("dexscreener") or {}
    urls: list[str] = []
    if search and ds.get("enabled", False):
        q = urllib.parse.quote(search.strip())
        urls.append(f"https://dexscreener.com/search?q={q}")
    if search and actions.get("open_axiom_token", True):
        urls.append(
            actions.get(
                "axiom_discover_url",
                "https://axiom.trade/discover?chain=sol",
            )
        )
    if not urls and actions.get("open_axiom_pulse"):
        urls.append(
            actions.get("axiom_pulse_url", "https://axiom.trade/pulse?chain=sol")
        )
    return urls[:2]


def primary_url(
    actions: dict[str, Any],
    *,
    mint: str | None,
    search: str | None,
    symbol: str | None = None,
    snap: dict[str, Any] | None = None,
) -> str | None:
    urls = alert_urls(
        actions, mint=mint, search=search, symbol=symbol, snap=snap
    )
    return urls[0] if urls else None
