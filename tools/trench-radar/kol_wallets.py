"""Load KOL buyer wallets (names for alerts)."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parent


def load_kol_wallet_map(cfg: dict) -> dict[str, dict[str, str]]:
    kb = cfg.get("kol_buy", {}) or {}
    if not kb.get("enabled", False):
        return {}

    by_addr: dict[str, dict[str, str]] = {}

    extra = kb.get("wallets") or []
    for item in extra:
        if isinstance(item, str) and item.strip():
            addr = item.strip()
            by_addr[addr] = {"address": addr, "name": "", "handle": ""}
        elif isinstance(item, dict) and item.get("address"):
            addr = str(item["address"]).strip()
            by_addr[addr] = {
                "address": addr,
                "name": str(item.get("name") or ""),
                "handle": str(item.get("handle") or ""),
            }

    rel = kb.get("wallets_file", "kol_wallets.yaml")
    path = ROOT / rel
    if path.is_file():
        data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        for item in data.get("wallets") or []:
            if not isinstance(item, dict) or not item.get("address"):
                continue
            addr = str(item["address"]).strip()
            by_addr[addr] = {
                "address": addr,
                "name": str(item.get("name") or ""),
                "handle": str(item.get("handle") or ""),
            }

    return by_addr
