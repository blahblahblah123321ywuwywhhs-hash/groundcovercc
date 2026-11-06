"""Persist full alerts for dashboard + future model features."""

from __future__ import annotations

import json
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import yaml

from coin_archive import (
    find_og_matches,
    init_db,
    insert_alert_row,
    load_all_alerts,
    maybe_roll_utc_day,
    migrate_jsonl_to_db,
    rewrite_jsonl_for_day,
    update_payload,
)
from coin_archive import alerts_for_day as archive_alerts_for_day
from dex_fetch import fetch_token
from outcomes import attach_outcomes_batch, coin_of_the_day, suggest_training_label

ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "config.yaml"
ALERTS_PATH = ROOT / "alerts.jsonl"
_lock = threading.Lock()
_archive_ready = False


def _archive_cfg(cfg: dict | None = None) -> tuple[bool, Path]:
    cfg = cfg if cfg is not None else load_radar_config()
    block = cfg.get("archive") or {}
    enabled = bool(block.get("enabled", True))
    raw = block.get("db_path", "coin_archive.db")
    path = ROOT / raw if not str(raw).startswith("/") else Path(str(raw))
    return enabled, path


def ensure_archive(cfg: dict | None = None) -> Path | None:
    global _archive_ready
    enabled, db_path = _archive_cfg(cfg)
    if not enabled:
        return None
    init_db(db_path)
    if not _archive_ready:
        n = migrate_jsonl_to_db(ALERTS_PATH, db_path)
        if n:
            print(f"[archive] migrated {n} alerts from alerts.jsonl → {db_path.name}", flush=True)
        _archive_ready = True
    return db_path


def narrative_for(kind: str, title: str, message: str, search: str | None) -> str:
    if kind == "j7":
        return f"OG narrative · {search or 'keyword'}"
    if kind == "kol":
        return f"KOL activity · @{search or '?'}"
    if kind == "kol_buy":
        return f"KOL wallet buy · {search or '?'}"
    if kind == "runner":
        return "Trench heat / runner gauge"
    if kind == "pulse":
        return "Pump launch rate spike"
    if kind == "dev":
        return "Watched dev wallet launch"
    if kind == "dev_meta":
        return "Meta spam wave (e.g. poo clones)"
    return title[:80]


def record_alert(
    *,
    kind: str,
    title: str,
    message: str,
    mint: str | None = None,
    search: str | None = None,
    symbol: str | None = None,
    score: int | None = None,
    features: dict[str, float] | None = None,
    enrich_dex: bool = True,
    chain: str = "solana",
    dex_at_alert: dict[str, Any] | None = None,
    browser_skipped: str | None = None,
    silent: bool = False,
) -> None:
    cfg = load_radar_config()
    db_path = ensure_archive(cfg)
    acfg = cfg.get("archive") or {}
    if db_path and acfg.get("trim_jsonl_daily", True):
        maybe_roll_utc_day(ALERTS_PATH, db_path=db_path)

    row: dict[str, Any] = {
        "ts": time.time(),
        "day": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "kind": kind,
        "title": title,
        "message": message,
        "mint": mint,
        "search": search,
        "symbol": symbol,
        "score": score,
        "features": features or {},
        "narrative": narrative_for(kind, title, message, search),
        "dex": dex_at_alert,
        "browser_skipped": browser_skipped,
        "silent": silent,
    }
    if db_path and mint:
        ogs = find_og_matches(symbol=symbol, search=search, exclude_mint=mint, db_path=db_path)
        if ogs:
            row["og_matches"] = ogs
            top = ogs[0]
            print(
                f"[vamp/OG] {symbol or mint[:8]} — prior {top.get('symbol')} "
                f"({top.get('day')}) mint {str(top.get('mint', ''))[:12]}…",
                flush=True,
            )

    if db_path:
        insert_alert_row(row, db_path=db_path)

    with _lock:
        with ALERTS_PATH.open("a", encoding="utf-8") as f:
            f.write(json.dumps(row) + "\n")

    if enrich_dex and mint and not dex_at_alert:
        threading.Thread(
            target=_attach_dex_snapshot,
            args=(row["ts"], mint, chain),
            daemon=True,
        ).start()


def _attach_dex_snapshot(alert_ts: float, mint: str, chain: str) -> None:
    snap = None
    for attempt in range(4):
        snap = fetch_token(mint, chain)
        if snap:
            break
        time.sleep(2.0 + attempt * 2.0)
    if not snap:
        return
    rows = load_alerts()
    best_i: int | None = None
    best_d = 1e12
    for i, row in enumerate(rows):
        if row.get("mint") != mint:
            continue
        d = abs(float(row.get("ts", 0)) - alert_ts)
        if d < best_d:
            best_d = d
            best_i = i
    if best_i is None or best_d > 300.0:
        return
    rows[best_i]["dex"] = snap
    updated_row = rows[best_i]
    db_path = ensure_archive()
    if db_path:
        update_payload(mint, alert_ts, updated_row, db_path=db_path)
    with _lock:
        ALERTS_PATH.write_text(
            "\n".join(json.dumps(r) for r in rows) + ("\n" if rows else ""),
            encoding="utf-8",
        )


_DEX_LIVE_KEYS = (
    "liquidity_usd",
    "volume_h24_usd",
    "txns_total",
    "txns_h24",
    "market_cap_usd",
    "price_usd",
    "pair_url",
    "symbol",
    "fetched_at",
)


def merge_dex_for_display(alert: dict[str, Any]) -> dict[str, Any]:
    """Single Dex object for dashboard (alert snapshot + latest poll)."""
    base = dict(alert.get("dex") or {})
    live = alert.get("dex_now") or {}
    for k in _DEX_LIVE_KEYS:
        v = live.get(k)
        if v is not None and v != "":
            base[k] = v
    return base


def load_alerts() -> list[dict]:
    db_path = ensure_archive()
    if db_path:
        return load_all_alerts(db_path=db_path)
    if not ALERTS_PATH.exists():
        return []
    out: list[dict] = []
    for line in ALERTS_PATH.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            out.append(json.loads(line))
        except json.JSONDecodeError:
            continue
    return out


def load_labels_by_mint() -> dict[str, str]:
    path = ROOT / "labels.jsonl"
    if not path.exists():
        return {}
    m: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        try:
            row = json.loads(line)
            mint = row.get("mint")
            if isinstance(mint, str):
                m[mint] = str(row.get("label", ""))
        except json.JSONDecodeError:
            continue
    return m


def alerts_for_day(day: str | None = None) -> list[dict]:
    day = day or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    db_path = ensure_archive()
    if db_path:
        return archive_alerts_for_day(day, db_path=db_path)
    return [a for a in load_alerts() if a.get("day") == day]


def sync_board_jsonl_to_today() -> int:
    """Force today's alerts.jsonl only (archive DB unchanged)."""
    db_path = ensure_archive()
    if not db_path:
        return 0
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return rewrite_jsonl_for_day(day, ALERTS_PATH, db_path=db_path)


def load_radar_config() -> dict:
    if not CONFIG_PATH.exists():
        return {}
    try:
        return yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8")) or {}
    except (OSError, yaml.YAMLError):
        return {}


def rank_runners(
    alerts: list[dict],
    cfg: dict | None = None,
    *,
    attach_outcomes: bool = True,
) -> list[dict]:
    """Best-effort sort: labeled good first, then liquidity, then score.

    attach_outcomes=False skips Dex prefetch + horizon/peak attachment (fast path for dashboard first paint).
    """
    labels = load_labels_by_mint()

    def key(a: dict) -> tuple:
        dex = a.get("dex") or {}
        liq = float(dex.get("liquidity_usd") or 0)
        vol = float(dex.get("volume_h24_usd") or 0)
        score = int(a.get("score") or 0)
        label = (labels.get(a.get("mint") or "") or "").lower()
        good = 1 if label in ("good", "runner", "worth") else 0
        return (good, liq, vol, score, float(a.get("ts") or 0))

    unique: dict[str, dict] = {}
    for a in sorted(alerts, key=lambda x: float(x.get("ts") or 0), reverse=True):
        mint = a.get("mint")
        if mint and mint not in unique:
            unique[mint] = a
        elif not mint:
            unique[f"_nomin_{a.get('ts')}"] = a
    ranked = sorted(unique.values(), key=key, reverse=True)
    cfg = cfg if cfg is not None else load_radar_config()
    for a in ranked:
        mint = a.get("mint")
        if mint and mint in labels:
            a["your_label"] = labels[mint]
    had_dex = {id(a): bool(a.get("dex")) for a in ranked}
    if attach_outcomes:
        attach_outcomes_batch(ranked, cfg)
    chain = "solana"
    ds = ((cfg or {}).get("actions") or {}).get("dexscreener") or {}
    if ds.get("chain"):
        chain = str(ds["chain"])
    for a in ranked:
        a["dex"] = merge_dex_for_display(a)
        mint = a.get("mint")
        if attach_outcomes and mint and a.get("dex") and not had_dex.get(id(a)):
            threading.Thread(
                target=_attach_dex_snapshot,
                args=(float(a.get("ts") or 0), str(mint), chain),
                daemon=True,
            ).start()
        sug, reason = suggest_training_label(a)
        a["outcome_label_suggested"] = sug
        a["outcome_label_reason"] = reason
    return ranked


def best_coin_today(cfg: dict | None = None) -> dict | None:
    cfg = cfg if cfg is not None else load_radar_config()
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return coin_of_the_day(alerts_for_day(day), cfg)
