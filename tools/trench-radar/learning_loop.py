"""Auto-label from Dex outcomes + periodic weight/model updates."""

from __future__ import annotations

import json
import threading
import time
from pathlib import Path
from typing import Any

import yaml

from accuracy_stats import compute_accuracy, maybe_adjust_from_accuracy
from alert_store import alerts_for_day, load_alerts, load_radar_config, rank_runners
from outcomes import attach_outcomes_batch, suggest_training_label
from tune_runner import (
    LABELS_PATH,
    append_jsonl,
    apply_suggestions_silent,
    labeled_rows,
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
    alerts = load_alerts()
    pending = [a for a in alerts if isinstance(a.get("mint"), str) and a["mint"] not in known]
    attach_outcomes_batch(pending, cfg)
    added = 0
    for snap in pending:
        mint = snap.get("mint")
        if not isinstance(mint, str):
            continue
        label, reason = suggest_training_label(snap)
        if not label:
            continue
        append_jsonl(
            LABELS_PATH,
            {
                "ts": time.time(),
                "mint": mint,
                "label": label,
                "note": f"auto:{reason}",
                "source": "outcome_phase5",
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


def _persist_config_patch(data: dict[str, Any]) -> None:
    path = ROOT / "config.yaml"
    if not path.exists():
        return
    path.write_text(yaml.dump(data, default_flow_style=False, sort_keys=False), encoding="utf-8")


def _apply_config_changes(changes: dict[str, Any], data: dict[str, Any]) -> None:
    for key, val in changes.items():
        if key == "runner.alert_score":
            data.setdefault("runner", {})["alert_score"] = val
        elif key == "actions.smart_browser":
            data.setdefault("actions", {})["smart_browser"] = val
        elif key == "actions.browser_min_score":
            data.setdefault("actions", {})["browser_min_score"] = val


def _maybe_tune_from_accuracy(cfg: dict, radar: Any | None) -> bool:
    if not (cfg.get("accuracy") or {}).get("auto_adjust_alert_score"):
        return False
    ranked = rank_runners(alerts_for_day(), cfg)
    stats = compute_accuracy(ranked, cfg)
    changes = maybe_adjust_from_accuracy(cfg, stats)
    if not changes:
        return False
    path = ROOT / "config.yaml"
    data = yaml.safe_load(path.read_text(encoding="utf-8")) or {} if path.exists() else {}
    _apply_config_changes(changes, data)
    _persist_config_patch(data)
    state = _load_state()
    state["last_accuracy_tune"] = time.time()
    state["last_accuracy_pct"] = stats.get("accuracy_pct")
    state["last_alert_score"] = (data.get("runner") or {}).get("alert_score")
    _save_state(state)
    print(
        f"[learning] accuracy {stats.get('accuracy_pct')}% → config patch {changes}",
        flush=True,
    )
    if radar is not None:
        radar.reload_from_disk()
    return True


def run_tick(cfg: dict, radar: Any | None = None) -> None:
    auto_label_from_outcomes(cfg)
    _maybe_tune_from_accuracy(cfg, radar)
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
                fresh = load_radar_config()
                run_tick(fresh, radar=radar)
            except Exception as e:
                print(f"[learning] tick error: {e}", flush=True)
            time.sleep(interval)

    threading.Thread(target=loop, daemon=True, name="learning-loop").start()
    threading.Thread(
        target=lambda: run_tick(load_radar_config(), radar=radar),
        daemon=True,
        name="learning-loop-initial",
    ).start()
    ac = (cfg.get("accuracy") or {}).get("auto_adjust_alert_score", False)
    print(
        f"[learning] auto-loop every {interval}s "
        f"(outcomes→labels→apply/train{' + accuracy→config' if ac else ''})",
        flush=True,
    )
