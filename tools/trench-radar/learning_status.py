"""Learning + self-correction status for dashboard and debugging."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from accuracy_stats import compute_accuracy, parse_accuracy_cfg
from alert_store import alerts_for_day, load_radar_config, rank_runners
from tune_runner import LABELS_PATH, labeled_rows

ROOT = Path(__file__).resolve().parent
STATE_PATH = ROOT / ".learning_state.json"
def _load_state() -> dict[str, Any]:
    if not STATE_PATH.exists():
        return {}
    try:
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def count_labels() -> int:
    return len(labeled_rows())


def get_self_correction_status(
    cfg: dict[str, Any] | None = None,
    *,
    ranked: list[dict] | None = None,
) -> dict[str, Any]:
    cfg = cfg if cfg is not None else load_radar_config()
    lc = cfg.get("learning") or {}
    runner = cfg.get("runner") or {}
    actions = cfg.get("actions") or {}
    ac = parse_accuracy_cfg(cfg)
    state = _load_state()

    if ranked is None:
        ranked = rank_runners(alerts_for_day(), cfg)
    accuracy = compute_accuracy(ranked, cfg)

    model_path = ROOT / str(runner.get("model_path", "runner_model.json"))
    model_ok = model_path.is_file()

    return {
        "learning_enabled": bool(lc.get("enabled", True)),
        "auto_label": bool(lc.get("auto_label_from_outcomes", True)),
        "auto_apply_every": int(lc.get("auto_apply_every_n_labels", 12)),
        "auto_train_every": int(lc.get("auto_train_every_n_labels", 25)),
        "label_count": count_labels(),
        "labels_at_last_apply": int(state.get("labels_at_last_apply", 0)),
        "labels_at_last_train": int(state.get("labels_at_last_train", 0)),
        "last_accuracy_tune": state.get("last_accuracy_tune"),
        "last_alert_score": state.get("last_alert_score"),
        "use_model": bool(runner.get("use_model")),
        "model_file_present": model_ok,
        "alert_score": int(runner.get("alert_score", 65)),
        "smart_browser": bool(actions.get("smart_browser")),
        "browser_min_score": int(actions.get("browser_min_score", 65)),
        "auto_adjust_alert_score": ac["auto_adjust_alert_score"],
        "auto_adjust_browser": bool((cfg.get("accuracy") or {}).get("auto_adjust_browser", False)),
        "accuracy": accuracy,
        "correction_active": bool(
            lc.get("enabled", True)
            and (
                lc.get("auto_label_from_outcomes", True)
                or ac["auto_adjust_alert_score"]
                or lc.get("auto_apply_every_n_labels")
            )
        ),
    }
