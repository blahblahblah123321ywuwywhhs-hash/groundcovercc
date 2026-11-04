#!/usr/bin/env python3
"""One-off: parse kol_wallets_raw.txt → kol_wallets.yaml"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "kol_wallets_raw.txt"
OUT = ROOT / "kol_wallets.yaml"

BASE58 = re.compile(r"\b([1-9A-HJ-NP-Za-km-z]{32,44})\b")
TUPLE = re.compile(
    r"\(\s*['\"]([1-9A-HJ-NP-Za-km-z]{32,44})['\"]\s*,\s*['\"]([^'\"]+)['\"]\s*,\s*['\"](@[^'\"]+)['\"]\s*\)"
)


def main() -> None:
    text = RAW.read_text(encoding="utf-8")
    entries: dict[str, dict[str, str]] = {}

    for m in TUPLE.finditer(text):
        addr, name, handle = m.group(1), m.group(2), m.group(3)
        entries[addr] = {"address": addr, "name": name, "handle": handle}

    for m in BASE58.finditer(text):
        addr = m.group(1)
        if addr in entries:
            continue
        entries[addr] = {"address": addr, "name": "", "handle": ""}

    lines = ["# KOL buyer wallets (not dev/deployer). Loaded by radar when kol_buy.enabled.\n", "wallets:\n"]
    for addr in sorted(entries.keys()):
        e = entries[addr]
        lines.append(f"  - address: {addr}\n")
        if e["name"]:
            n = e["name"].replace('"', '\\"')
            lines.append(f'    name: "{n}"\n')
        if e["handle"]:
            h = e["handle"].replace('"', '\\"')
            lines.append(f'    handle: "{h}"\n')
    OUT.write_text("".join(lines), encoding="utf-8")
    print(f"Wrote {len(entries)} wallets → {OUT}")


if __name__ == "__main__":
    main()
