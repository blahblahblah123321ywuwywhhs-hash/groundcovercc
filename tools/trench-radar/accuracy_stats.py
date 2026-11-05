"""Dashboard accuracy — did live alerts match Dex outcomes (north-star proxy)."""

from __future__ import annotations

from typing import Any

from outcomes import suggest_training_label

POSITIVE_LABELS = {"good", "runner", "worth", "yes"}
NEGATIVE_LABELS = {"bad", "spam", "rug", "trash", "no"}


def parse_accuracy_cfg(cfg: dict[str, Any] | None) -> dict[str, Any]:
    raw = (cfg or {}).get("accuracy") or {}
    runner = (cfg or {}).get("runner") or {}
    return {
        "min_peak_hit": float(raw.get("min_peak_hit", 3.0)),
        "use_alert_score": bool(raw.get("use_alert_score", True)),
        "alert_score": int(raw.get("alert_score", runner.get("alert_score", 65))),
        "auto_adjust_alert_score": bool(raw.get("auto_adjust_alert_score", False)),
        "auto_adjust_browser": bool(raw.get("auto_adjust_browser", True)),
        "min_live_samples": int(raw.get("min_live_samples", 8)),
    }


def is_live_call(alert: dict[str, Any], alert_score: int) -> bool:
    """Alerts the bot treated as worth your attention (non-silent, scored)."""
    if alert.get("silent"):
        return False
    kind = alert.get("kind") or ""
    if kind == "kol_buy":
        return True
    score = int(alert.get("score") or 0)
    return score >= alert_score


def outcome_hit(alert: dict[str, Any], min_peak: float) -> bool | None:
    """
    True = hit (≥ min_peak or auto-label good), False = miss, None = not resolved yet.
    """
    suggested, _ = suggest_training_label(alert)
    if suggested == "good":
        return True
    if suggested == "bad":
        return False
    peak = float(alert.get("peak_mult") or 0)
    if peak >= min_peak:
        return True
    tier = (alert.get("peak_tier") or alert.get("outcome") or "").lower()
    if tier in ("trash", "dead", "rug"):
        life = alert.get("lifetime_label") or ""
        if life.startswith("dead") or tier in ("trash", "rug"):
            return False
    if tier in ("no data", "pending", "—", ""):
        return None
    if peak > 0 and peak < min_peak:
        return False
    return None


def compute_accuracy(runners: list[dict], cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    ac = parse_accuracy_cfg(cfg)
    min_peak = ac["min_peak_hit"]
    alert_score = ac["alert_score"]

    live_hits = 0
    live_misses = 0
    live_pending = 0
    all_resolved = 0
    all_hits = 0

    label_compared = 0
    label_agree = 0

    for r in runners:
        hit = outcome_hit(r, min_peak)
        if hit is True:
            all_resolved += 1
            all_hits += 1
        elif hit is False:
            all_resolved += 1
        if not is_live_call(r, alert_score):
            continue
        if hit is True:
            live_hits += 1
        elif hit is False:
            live_misses += 1
        else:
            live_pending += 1

        yl = (r.get("your_label") or "").lower().strip()
        sug = r.get("outcome_label_suggested")
        if yl and sug in ("good", "bad"):
            label_compared += 1
            want_good = yl in POSITIVE_LABELS
            want_bad = yl in NEGATIVE_LABELS
            if (want_good and sug == "good") or (want_bad and sug == "bad"):
                label_agree += 1

    live_decided = live_hits + live_misses
    accuracy_pct = round(100.0 * live_hits / live_decided, 1) if live_decided else None
    overall_pct = round(100.0 * all_hits / all_resolved, 1) if all_resolved else None
    label_pct = (
        round(100.0 * label_agree / label_compared, 1) if label_compared else None
    )

    return {
        "accuracy_pct": accuracy_pct,
        "overall_hit_pct": overall_pct,
        "label_agreement_pct": label_pct,
        "live_hits": live_hits,
        "live_misses": live_misses,
        "live_pending": live_pending,
        "live_calls": live_hits + live_misses + live_pending,
        "resolved_mints": all_resolved,
        "min_peak_hit": min_peak,
        "alert_score_threshold": alert_score,
        "definition": f"Live (score≥{alert_score} or KOL buy): peak/outcome ≥{min_peak:g}× or auto-good = hit",
        "auto_adjust_enabled": ac["auto_adjust_alert_score"],
    }


def maybe_adjust_from_accuracy(
    cfg: dict[str, Any], stats: dict[str, Any]
) -> dict[str, Any] | None:
    """
    Closed loop from live accuracy → stricter alert_score + browser gate when missing.
    Returns dict of config keys to persist (empty means no change).
    """
    ac = parse_accuracy_cfg(cfg)
    if not ac["auto_adjust_alert_score"]:
        return None
    pct = stats.get("accuracy_pct")
    decided = (stats.get("live_hits") or 0) + (stats.get("live_misses") or 0)
    if pct is None or decided < ac["min_live_samples"]:
        return None

    runner = cfg.setdefault("runner", {})
    actions = cfg.setdefault("actions", {})
    cur = int(runner.get("alert_score", 65))
    browser_min = int(actions.get("browser_min_score", cur))
    changes: dict[str, Any] = {}

    if pct < 25:
        if cur < 92:
            changes["runner.alert_score"] = min(92, cur + 3)
        if ac["auto_adjust_browser"]:
            changes["actions.smart_browser"] = True
            if browser_min < 88:
                changes["actions.browser_min_score"] = min(88, browser_min + 2)
    elif pct > 55:
        if cur > 52:
            changes["runner.alert_score"] = max(52, cur - 2)
        if ac["auto_adjust_browser"] and browser_min > 58:
            changes["actions.browser_min_score"] = max(58, browser_min - 1)

    if not changes:
        return None
    for k, v in changes.items():
        if k == "runner.alert_score":
            runner["alert_score"] = v
        elif k == "actions.smart_browser":
            actions["smart_browser"] = v
        elif k == "actions.browser_min_score":
            actions["browser_min_score"] = v
    return changes
