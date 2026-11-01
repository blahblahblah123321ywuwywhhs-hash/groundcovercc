"""Flexible runner gauge from launch-stream features (not a fixed 50-in-10 gate)."""

from __future__ import annotations

import json
import time
from collections import deque
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent


@dataclass
class CreateEvent:
    ts: float
    symbol: str
    mint: str | None
    creator: str | None
    is_meta: bool


@dataclass
class RunnerEvaluation:
    score: int
    tier: str  # "none" | "watch" | "alert" | "strong"
    features: dict[str, float]


class RunnerScorer:
    def __init__(self, cfg: dict, meta_keywords: list[str]) -> None:
        rc = cfg.get("runner", {}) or {}
        self.enabled = bool(rc.get("enabled", False))
        self.replace_pulse = bool(rc.get("replace_pulse", True))
        self.window_sec = int(rc.get("window_minutes", 10)) * 60
        self.recent_sec = int(rc.get("recent_minutes", 2)) * 60
        self.baseline = max(1, int(rc.get("baseline_launches", 50)))
        self.watch_score = int(rc.get("watch_score", 48))
        self.alert_score = int(rc.get("alert_score", 62))
        self.strong_score = int(rc.get("strong_score", 78))
        self.cooldown = int(rc.get("cooldown_seconds", 120))
        self.log_signals = bool(rc.get("log_signals", True))
        w = rc.get("weights", {}) or {}
        self.w_velocity = float(w.get("velocity", 0.30))
        self.w_accel = float(w.get("acceleration", 0.25))
        self.w_unique = float(w.get("uniqueness", 0.20))
        self.w_clean = float(w.get("clean_ratio", 0.25))
        self.kol_boost = float(w.get("kol_activity_boost", 0.10))
        kw = rc.get("meta_keywords")
        if kw:
            self.meta_keywords = [k.lower() for k in kw if isinstance(k, str) and k.strip()]
        else:
            self.meta_keywords = meta_keywords
        self.events: deque[CreateEvent] = deque()
        self._last_kol_ts = 0.0

    def note_kol_activity(self) -> None:
        self._last_kol_ts = time.time()

    def ingest(
        self,
        *,
        symbol: str,
        mint: str | None,
        creator: str | None,
    ) -> RunnerEvaluation:
        now = time.time()
        sym_l = symbol.lower()
        is_meta = bool(self.meta_keywords) and any(k in sym_l for k in self.meta_keywords)
        self.events.append(
            CreateEvent(
                ts=now,
                symbol=symbol,
                mint=mint,
                creator=creator,
                is_meta=is_meta,
            )
        )
        cutoff = now - self.window_sec
        while self.events and self.events[0].ts < cutoff:
            self.events.popleft()

        ev = self.evaluate(now)
        if self.log_signals:
            self._log_signal(mint, symbol, ev)
        return ev

    def evaluate(self, now: float | None = None) -> RunnerEvaluation:
        now = now or time.time()
        events = list(self.events)
        n = len(events)
        if n == 0:
            return RunnerEvaluation(0, "none", {})

        recent_cut = now - self.recent_sec
        recent = sum(1 for e in events if e.ts >= recent_cut)
        older = n - recent
        meta_n = sum(1 for e in events if e.is_meta)
        clean_n = n - meta_n
        symbols = [e.symbol.lower() for e in events]
        unique = len(set(symbols))

        velocity = min(1.0, n / self.baseline)
        accel_ratio = recent / max(1, older)
        accel = min(1.0, accel_ratio / 2.0)  # 2x recent vs older ≈ max
        uniqueness = unique / n
        clean_ratio = clean_n / n

        score_f = 100.0 * (
            self.w_velocity * velocity
            + self.w_accel * accel
            + self.w_unique * uniqueness
            + self.w_clean * clean_ratio
        )
        if self.kol_boost and (now - self._last_kol_ts) < 600:
            score_f += 100.0 * self.kol_boost

        score = int(max(0, min(100, round(score_f))))
        features = {
            "launches": float(n),
            "recent_launches": float(recent),
            "meta_launches": float(meta_n),
            "unique_symbols": float(unique),
            "velocity": velocity,
            "acceleration": accel,
            "uniqueness": uniqueness,
            "clean_ratio": clean_ratio,
        }

        if score >= self.strong_score:
            tier = "strong"
        elif score >= self.alert_score:
            tier = "alert"
        elif score >= self.watch_score:
            tier = "watch"
        else:
            tier = "none"
        return RunnerEvaluation(score, tier, features)

    def _log_signal(self, mint: str | None, symbol: str, ev: RunnerEvaluation) -> None:
        path = ROOT / "signals.jsonl"
        row = {
            "ts": time.time(),
            "mint": mint,
            "symbol": symbol,
            "score": ev.score,
            "tier": ev.tier,
            "features": ev.features,
        }
        try:
            with path.open("a", encoding="utf-8") as f:
                f.write(json.dumps(row) + "\n")
        except OSError:
            pass
