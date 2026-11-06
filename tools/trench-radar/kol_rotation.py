"""Auto-pick + rotate which KOL wallets get PumpDev subscription slots."""

from __future__ import annotations

import json
import random
import time
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
STATE_PATH = ROOT / ".kol_rotation.json"


def _load_state() -> dict[str, Any]:
    if not STATE_PATH.exists():
        return {"offset": 0, "last_buy_ts": {}, "current_batch": []}
    try:
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {"offset": 0, "last_buy_ts": {}, "current_batch": []}


def _save_state(state: dict[str, Any]) -> None:
    STATE_PATH.write_text(json.dumps(state, indent=2), encoding="utf-8")


def note_kol_wallet_buy(wallet: str) -> None:
    state = _load_state()
    buys = state.setdefault("last_buy_ts", {})
    buys[wallet] = time.time()
    _save_state(state)


def pick_kol_subscribe_wallets(
    all_addrs: set[str],
    cfg: dict[str, Any],
) -> list[str]:
    """
    Up to `cap` wallets for subscribeAccountTrade.
    Hot (recent buy) first, then rotating random batch through the full list.
    Manual priority_wallets in config still wins if non-empty.
    """
    kb = cfg.get("kol_buy") or {}
    cap = int(kb.get("max_wallet_subscriptions", 0))
    if cap <= 0:
        import os

        cap = 25 if os.environ.get("PUMPDEV_API_KEY") else 5

    manual = [str(a).strip() for a in (kb.get("priority_wallets") or []) if a]
    if manual:
        out: list[str] = []
        for a in manual:
            if a in all_addrs and a not in out:
                out.append(a)
        for a in sorted(all_addrs):
            if len(out) >= cap:
                break
            if a not in out:
                out.append(a)
        return out[:cap]

    if not kb.get("auto_rotate_wallets", True):
        return sorted(all_addrs)[:cap]

    pool = sorted(all_addrs)
    if not pool:
        return []

    state = _load_state()
    buys: dict[str, float] = state.get("last_buy_ts") or {}
    now = time.time()
    hot_days = float(kb.get("hot_wallet_days", 7))
    hot_cutoff = now - hot_days * 86400

    hot = sorted(
        (w for w in pool if float(buys.get(w, 0)) >= hot_cutoff),
        key=lambda w: float(buys.get(w, 0)),
        reverse=True,
    )[:cap]

    need = cap - len(hot)
    chosen = list(hot)
    if need <= 0:
        state["current_batch"] = chosen
        _save_state(state)
        return chosen

    cold = [w for w in pool if w not in chosen]
    offset = int(state.get("offset", 0)) % max(1, len(cold))
    rotate_seed = int(kb.get("rotate_seed", 5291)) + offset
    rng = random.Random(rotate_seed)
    shuffled = cold.copy()
    rng.shuffle(shuffled)
    # Round-robin slice
    batch: list[str] = []
    for i in range(need):
        batch.append(shuffled[(offset + i) % len(shuffled)])
    chosen.extend(batch)
    state["current_batch"] = chosen
    _save_state(state)
    return chosen[:cap]


def maybe_rotate_inactive_batch(all_addrs: set[str], cfg: dict[str, Any]) -> bool:
    """Advance rotation when current batch had no buys in rotate_hours."""
    kb = cfg.get("kol_buy") or {}
    if not kb.get("auto_rotate_wallets", True):
        return False
    if kb.get("priority_wallets"):
        return False

    hours = float(kb.get("rotate_hours", 6))
    state = _load_state()
    batch = state.get("current_batch") or []
    if not batch:
        return False

    buys = state.get("last_buy_ts") or {}
    now = time.time()
    last_rot = float(state.get("last_rotate_ts", 0))
    if now - last_rot < hours * 3600:
        return False

    recent = any(now - float(buys.get(w, 0)) < hours * 3600 for w in batch)
    if recent:
        state["last_rotate_ts"] = now
        _save_state(state)
        return False

    pool = sorted(all_addrs)
    cap = int(kb.get("max_wallet_subscriptions", 25))
    state["offset"] = (int(state.get("offset", 0)) + cap) % max(1, len(pool))
    state["last_rotate_ts"] = now
    _save_state(state)
    print(
        f"[kol] rotating wallet batch → offset {state['offset']} "
        f"(no buys from prior {len(batch)} in {hours:.0f}h)",
        flush=True,
    )
    return True
