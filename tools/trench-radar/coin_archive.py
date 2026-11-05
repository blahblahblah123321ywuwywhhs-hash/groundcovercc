"""Permanent alert archive (SQLite) — daily board clears; history stays for OG / vamp lookup."""

from __future__ import annotations

import json
import re
import sqlite3
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
DEFAULT_DB = ROOT / "coin_archive.db"
_lock = threading.Lock()
_day_lock = threading.Lock()
_last_utc_day: str | None = None


def normalize_symbol(symbol: str | None) -> str:
    if not symbol:
        return ""
    s = symbol.strip().lower()
    s = re.sub(r"^\$+", "", s)
    s = re.sub(r"[^a-z0-9]+", "", s)
    return s


def _connect(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path | None = None) -> Path:
    path = db_path or DEFAULT_DB
    with _lock:
        conn = _connect(path)
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ts REAL NOT NULL,
                day TEXT NOT NULL,
                mint TEXT,
                symbol TEXT,
                symbol_norm TEXT,
                search TEXT,
                kind TEXT,
                score INTEGER,
                payload TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_alerts_day ON alerts(day);
            CREATE INDEX IF NOT EXISTS idx_alerts_symbol ON alerts(symbol_norm);
            CREATE INDEX IF NOT EXISTS idx_alerts_search ON alerts(search);
            CREATE INDEX IF NOT EXISTS idx_alerts_mint ON alerts(mint);
            CREATE INDEX IF NOT EXISTS idx_alerts_ts ON alerts(ts DESC);
            """
        )
        conn.commit()
        conn.close()
    return path


def migrate_jsonl_to_db(jsonl_path: Path, db_path: Path | None = None) -> int:
    if not jsonl_path.is_file():
        return 0
    path = init_db(db_path)
    conn = _connect(path)
    try:
        existing = conn.execute("SELECT COUNT(*) FROM alerts").fetchone()[0]
        if existing > 0:
            return 0
        n = 0
        for line in jsonl_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            insert_alert_row(row, db_path=path, conn=conn)
            n += 1
        conn.commit()
        return n
    finally:
        conn.close()


def insert_alert_row(
    row: dict[str, Any],
    *,
    db_path: Path | None = None,
    conn: sqlite3.Connection | None = None,
) -> None:
    path = init_db(db_path)
    payload = json.dumps(row)
    sym = row.get("symbol")
    args = (
        float(row.get("ts") or 0),
        str(row.get("day") or ""),
        row.get("mint"),
        sym,
        normalize_symbol(str(sym) if sym else None),
        row.get("search"),
        row.get("kind"),
        int(row.get("score") or 0) if row.get("score") is not None else None,
        payload,
    )
    if conn is not None:
        conn.execute(
            """
            INSERT INTO alerts (ts, day, mint, symbol, symbol_norm, search, kind, score, payload)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            args,
        )
        return
    with _lock:
        c = _connect(path)
        try:
            c.execute(
                """
                INSERT INTO alerts (ts, day, mint, symbol, symbol_norm, search, kind, score, payload)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                args,
            )
            c.commit()
        finally:
            c.close()


def update_payload(mint: str, alert_ts: float, row: dict[str, Any], db_path: Path | None = None) -> None:
    path = db_path or DEFAULT_DB
    if not path.is_file():
        return
    payload = json.dumps(row)
    with _lock:
        conn = _connect(path)
        try:
            conn.execute(
                """
                UPDATE alerts SET payload = ?
                WHERE mint = ? AND ABS(ts - ?) < 1.0
                """,
                (payload, mint, alert_ts),
            )
            conn.commit()
        finally:
            conn.close()


def alerts_for_day(day: str | None = None, db_path: Path | None = None) -> list[dict]:
    day = day or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    path = db_path or DEFAULT_DB
    if not path.is_file():
        return []
    conn = _connect(path)
    try:
        cur = conn.execute(
            "SELECT payload FROM alerts WHERE day = ? ORDER BY ts DESC",
            (day,),
        )
        out: list[dict] = []
        for r in cur.fetchall():
            try:
                out.append(json.loads(r["payload"]))
            except json.JSONDecodeError:
                continue
        return out
    finally:
        conn.close()


def load_all_alerts(db_path: Path | None = None) -> list[dict]:
    path = db_path or DEFAULT_DB
    if not path.is_file():
        return []
    conn = _connect(path)
    try:
        cur = conn.execute("SELECT payload FROM alerts ORDER BY ts ASC")
        out: list[dict] = []
        for r in cur.fetchall():
            try:
                out.append(json.loads(r["payload"]))
            except json.JSONDecodeError:
                continue
        return out
    finally:
        conn.close()


def find_og_matches(
    *,
    symbol: str | None = None,
    search: str | None = None,
    exclude_mint: str | None = None,
    limit: int = 8,
    db_path: Path | None = None,
) -> list[dict[str, Any]]:
    """Prior mints with same normalized symbol or OG search — vamp / clone lookup."""
    path = db_path or DEFAULT_DB
    if not path.is_file():
        return []
    sym_n = normalize_symbol(symbol)
    search_l = (search or "").strip().lower()
    conn = _connect(path)
    try:
        rows: list[sqlite3.Row] = []
        if sym_n:
            rows.extend(
                conn.execute(
                    """
                    SELECT ts, day, mint, symbol, symbol_norm, search, kind, score, payload
                    FROM alerts
                    WHERE symbol_norm = ? AND (? IS NULL OR mint IS NULL OR mint != ?)
                    ORDER BY ts DESC
                    LIMIT ?
                    """,
                    (sym_n, exclude_mint, exclude_mint, limit),
                ).fetchall()
            )
        if search_l and len(rows) < limit:
            seen = {r["mint"] for r in rows if r["mint"]}
            for r in conn.execute(
                """
                SELECT ts, day, mint, symbol, symbol_norm, search, kind, score, payload
                FROM alerts
                WHERE search IS NOT NULL AND LOWER(search) = ?
                  AND (? IS NULL OR mint IS NULL OR mint != ?)
                ORDER BY ts DESC
                LIMIT ?
                """,
                (search_l, exclude_mint, exclude_mint, limit * 2),
            ).fetchall():
                if r["mint"] in seen:
                    continue
                rows.append(r)
                seen.add(r["mint"])
                if len(rows) >= limit:
                    break
        out: list[dict[str, Any]] = []
        for r in rows[:limit]:
            try:
                payload = json.loads(r["payload"])
            except json.JSONDecodeError:
                payload = {}
            out.append(
                {
                    "ts": r["ts"],
                    "day": r["day"],
                    "mint": r["mint"],
                    "symbol": r["symbol"],
                    "search": r["search"],
                    "kind": r["kind"],
                    "score": r["score"],
                    "peak_mult": payload.get("peak_mult"),
                    "peak_tier": payload.get("peak_tier"),
                    "your_label": payload.get("your_label"),
                }
            )
        return out
    finally:
        conn.close()


def rewrite_jsonl_for_day(day: str, jsonl_path: Path, db_path: Path | None = None) -> int:
    """Daily board file = today only; archive DB keeps everything."""
    rows = alerts_for_day(day, db_path=db_path)
    text = "\n".join(json.dumps(r) for r in sorted(rows, key=lambda x: float(x.get("ts") or 0))) + (
        "\n" if rows else ""
    )
    jsonl_path.write_text(text, encoding="utf-8")
    return len(rows)


def maybe_roll_utc_day(jsonl_path: Path, db_path: Path | None = None) -> bool:
    """On UTC day change, trim alerts.jsonl to today (archive unchanged)."""
    global _last_utc_day
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with _day_lock:
        if _last_utc_day is None:
            _last_utc_day = today
            return False
        if _last_utc_day == today:
            return False
        prev = _last_utc_day
        _last_utc_day = today
    n = rewrite_jsonl_for_day(today, jsonl_path, db_path=db_path)
    print(
        f"[archive] UTC day {prev} → {today}: board jsonl cleared to today only ({n} rows); DB keeps history",
        flush=True,
    )
    return True
