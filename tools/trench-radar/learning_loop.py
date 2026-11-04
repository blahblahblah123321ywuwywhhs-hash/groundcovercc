"""Auto-label from Dex outcomes + periodic weight/model updates."""

from __future__ import annotations

import json
import threading
import time
from pathlib import Path
from typing import Any

import yaml

from alert_store import load_alerts
from outcomes import attach_outcome
from tune_runner import (
    LABELS_PATH,
    append_jsonl,
    apply_suggestions_silent,
    labeled_rows,
    suggest_label_from_outcome,
    train_model_silent,
)

ROOT = Path(__file__).resolve().parent
STATE_PATH = ROOT / ".learning_state.json"


def _load_state() -> dict[str, Any]:
    if not STATE_PATH.exists():
        return {}
    try:
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def _save_state(state: dict[str, Any]) -> None:
    STATE_PATH.write_text(json.dumps(state, indent=2), encoding="utf-8")


def _existing_label_mints() -> set[str]:
    if not LABELS_PATH.exists():
        return set()
    out: set[str] = set()
    for line in LABELS_PATH.read_text(encoding="utf-8").splitlines():
        try:
            row = json.loads(line)
            mint = row.get("mint")
            if isinstance(mint, str):
                out.add(mint)
        except json.JSONDecodeError:
            continue
    return out


def auto_label_from_outcomes(cfg: dict) -> int:
    lc = cfg.get("learning", {}) or {}
    if not lc.get("auto_label_from_outcomes", True):
        return 0

    known = _existing_label_mints()
    added = 0
    for alert in load_alerts():
        mint = alert.get("mint")
        if not isinstance(mint, str) or mint in known:
            continue
        snap = dict(alert)
        attach_outcome(snap, settings=cfg)
        outcome = snap.get("outcome")
        if outcome in (None, "pending", "—"):
            continue
        label = suggest_label_from_outcome(str(outcome))
        if not label:
            continue
        append_jsonl(
            LABELS_PATH,
            {
                "ts": time.time(),
                "mint": mint,
                "label": label,
                "note": f"auto:{outcome}",
                "source": "outcome",
            },
        )
        known.add(mint)
        added += 1
    if added:
        print(f"[learning] auto-labeled {added} mint(s) from Dex outcomes", flush=True)
    return added


def maybe_apply_and_train(cfg: dict) -> bool:
    lc = cfg.get("learning", {}) or {}
    state = _load_state()
    pairs = labeled_rows()
    n = len(pairs)
    apply_every = int(lc.get("auto_apply_every_n_labels", 12))
    train_every = int(lc.get("auto_train_every_n_labels", 25))

    changed = False
    last_apply = int(state.get("labels_at_last_apply", 0))
    if n >= apply_every and n - last_apply >= apply_every:
        if apply_suggestions_silent(cfg):
            state["labels_at_last_apply"] = n
            changed = True
            print(f"[learning] applied weight/threshold suggestions (n={n})", flush=True)

    last_train = int(state.get("labels_at_last_train", 0))
    if n >= train_every and n - last_train >= train_every:
        if train_model_silent(cfg):
            state["labels_at_last_train"] = n
            changed = True
            if lc.get("auto_enable_model", True):
                _enable_model_in_config(cfg)
            print(f"[learning] retrained runner model (n={n})", flush=True)

    _save_state(state)
    return changed


def _enable_model_in_config(cfg: dict) -> None:
    path = ROOT / "config.yaml"
    if not path.exists():
        return
    data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    runner = data.setdefault("runner", {})
    if runner.get("use_model"):
        return
    runner["use_model"] = True
    runner.setdefault("model_blend", 0.5)
    path.write_text(yaml.dump(data, default_flow_style=False, sort_keys=False), encoding="utf-8")
    print("[learning] set runner.use_model: true in config.yaml", flush=True)


def run_tick(cfg: dict, radar: Any | None = None) -> None:
    auto_label_from_outcomes(cfg)
    if maybe_apply_and_train(cfg) and radar is not None:
        radar.reload_from_disk()


def start_learning_loop(cfg: dict, radar: Any | None = None) -> None:
    lc = cfg.get("learning", {}) or {}
    if not lc.get("enabled", True):
        return
    interval = max(60, int(lc.get("check_interval_seconds", 120)))

    def loop() -> None:
        while True:
            try:
                run_tick(cfg, radar=radar)
            except Exception as e:
                print(f"[learning] tick error: {e}", flush=True)
            time.sleep(interval)

    threading.Thread(target=loop, daemon=True, name="learning-loop").start()
    print(f"[learning] auto-loop every {interval}s (outcomes → labels → apply/train)", flush=True)
