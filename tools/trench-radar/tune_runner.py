#!/usr/bin/env python3
"""
Label runner alerts and suggest config tweaks from your feedback.

Not ML training yet (Phase 2) — heuristic weight nudges from good vs bad labels.

Usage:
  python tune_runner.py label <mint> good|bad|spam [--note "..."]
  python tune_runner.py report
  python tune_runner.py suggest
  python tune_runner.py apply [--dry-run]
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent
SIGNALS_PATH = ROOT / "signals.jsonl"
LABELS_PATH = ROOT / "labels.jsonl"
CONFIG_PATH = ROOT / "config.yaml"

FEATURE_KEYS = ("velocity", "acceleration", "uniqueness", "clean_ratio")
WEIGHT_KEYS = ("velocity", "acceleration", "uniqueness", "clean_ratio")
POSITIVE = {"good", "runner", "yes", "1", "true", "worth"}
NEGATIVE = {"bad", "spam", "no", "0", "false", "skip", "rug"}


def load_jsonl(path: Path) -> list[dict]:
    if not path.exists():
        return []
    rows: list[dict] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            rows.append(json.loads(line))
        except json.JSONDecodeError:
            continue
    return rows


def append_jsonl(path: Path, row: dict) -> None:
    with path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(row) + "\n")


def normalize_label(raw: str) -> str:
    k = raw.lower().strip()
    if k in POSITIVE:
        return "good"
    if k in NEGATIVE:
        return "bad"
    raise SystemExit(f"Unknown label {raw!r}. Use good|bad|spam|runner|rug etc.")


def signal_for_mint(signals: list[dict], mint: str) -> dict | None:
    mint = mint.strip()
    matches = [s for s in signals if s.get("mint") == mint]
    if not matches:
        return None
    return max(matches, key=lambda s: float(s.get("ts", 0)))


def cmd_label(args: argparse.Namespace) -> None:
    label = normalize_label(args.label)
    row = {
        "ts": time.time(),
        "mint": args.mint.strip(),
        "label": label,
        "note": args.note or "",
    }
    append_jsonl(LABELS_PATH, row)
    sig = signal_for_mint(load_jsonl(SIGNALS_PATH), args.mint)
    if sig:
        print(f"Linked to signal score={sig.get('score')} symbol={sig.get('symbol')}")
    else:
        print("No matching mint in signals.jsonl yet — label saved anyway.")
    print(f"Appended → {LABELS_PATH}")


def labeled_rows() -> list[tuple[dict, dict]]:
    signals = load_jsonl(SIGNALS_PATH)
    labels = load_jsonl(LABELS_PATH)
    out: list[tuple[dict, dict]] = []
    for lab in labels:
        mint = lab.get("mint")
        if not isinstance(mint, str):
            continue
        sig = signal_for_mint(signals, mint)
        if sig and "features" in sig:
            out.append((lab, sig))
    return out


def cmd_report() -> None:
    pairs = labeled_rows()
    if not pairs:
        print("No labels linked to signals. Run radar, then:")
        print("  python tune_runner.py label <mint> good --note 'why'")
        return
    good_f: list[dict] = []
    bad_f: list[dict] = []
    good_scores: list[int] = []
    for lab, sig in pairs:
        feats = sig.get("features") or {}
        score = int(sig.get("score", 0))
        if lab.get("label") == "good":
            good_f.append(feats)
            good_scores.append(score)
        else:
            bad_f.append(feats)
    print(f"Linked labels: {len(pairs)} (good={len(good_f)}, bad={len(bad_f)})")
    if good_scores:
        print(f"Good alert scores: min={min(good_scores)} max={max(good_scores)} avg={sum(good_scores)/len(good_scores):.1f}")
    print("\nFeature averages (good vs bad):")
    for key in FEATURE_KEYS:
        g = _avg(good_f, key)
        b = _avg(bad_f, key)
        delta = g - b
        print(f"  {key:14}  good={g:.3f}  bad={b:.3f}  Δ={delta:+.3f}")


def _avg(rows: list[dict], key: str) -> float:
    if not rows:
        return 0.0
    return sum(float(r.get(key, 0)) for r in rows) / len(rows)


def cmd_suggest() -> dict:
    pairs = labeled_rows()
    if len(pairs) < 5:
        print("Need at least ~5 linked labels for suggestions (you have %d)." % len(pairs))
        print("Keep labeling — quality beats quantity.")
        return {}

    good_f = [sig["features"] for lab, sig in pairs if lab.get("label") == "good"]
    bad_f = [sig["features"] for lab, sig in pairs if lab.get("label") != "good"]
    if not good_f:
        print("No 'good' labels — add some with: tune_runner.py label <mint> good")
        return {}

    deltas = {k: _avg(good_f, k) - _avg(bad_f, k) for k in FEATURE_KEYS}
    total_pos = sum(max(0.0, v) for v in deltas.values()) or 1.0
    suggested = {k: max(0.05, min(0.45, max(0.0, deltas[k]) / total_pos)) for k in WEIGHT_KEYS}
    s = sum(suggested.values())
    suggested = {k: round(v / s, 3) for k, v in suggested.items()}

    good_scores = [
        int(sig.get("score", 0))
        for lab, sig in pairs
        if lab.get("label") == "good"
    ]
    alert_score = max(55, min(85, int(min(good_scores) - 3))) if good_scores else 62

    cfg = {}
    if CONFIG_PATH.exists():
        cfg = yaml.safe_load(CONFIG_PATH.read_text()) or {}
    runner = cfg.get("runner", {}) or {}
    current_w = runner.get("weights", {}) or {}

    print("Suggested runner.weights (from your good vs bad features):")
    for k in WEIGHT_KEYS:
        cur = current_w.get(k, "?")
        print(f"  {k}: {cur} → {suggested[k]}")
    print(f"\nSuggested alert_score: {runner.get('alert_score', '?')} → {alert_score}")
    print("\nApply with: python tune_runner.py apply")
    print("(Exponential learning = label often + retrain; this is step 1.)")

    return {"weights": suggested, "alert_score": alert_score}


def cmd_apply(dry_run: bool) -> None:
    suggestion = cmd_suggest()
    if not suggestion:
        return
    if not CONFIG_PATH.exists():
        print(f"Missing {CONFIG_PATH}")
        return
    cfg = yaml.safe_load(CONFIG_PATH.read_text()) or {}
    runner = cfg.setdefault("runner", {})
    runner.setdefault("weights", {})
    runner["weights"].update(suggestion["weights"])
    runner["alert_score"] = suggestion["alert_score"]
    if dry_run:
        print("\n--- dry-run config runner section ---")
        print(yaml.dump({"runner": runner}, default_flow_style=False))
        return
    CONFIG_PATH.write_text(yaml.dump(cfg, default_flow_style=False, sort_keys=False))
    print(f"Updated {CONFIG_PATH}. Toggle Radar OFF/ON in the menu bar app.")


def main() -> None:
    p = argparse.ArgumentParser(description="Tune runner weights from your labels.")
    sub = p.add_subparsers(dest="cmd", required=True)

    lp = sub.add_parser("label", help="Record good/bad for a mint")
    lp.add_argument("mint", help="Token mint from Dex/Axiom")
    lp.add_argument("label", help="good | bad | spam | runner | rug …")
    lp.add_argument("--note", default="", help="Why you labeled it")
    lp.set_defaults(func=cmd_label)

    sub.add_parser("report", help="Compare feature averages").set_defaults(
        func=lambda _a: cmd_report()
    )
    sub.add_parser("suggest", help="Print suggested weights").set_defaults(
        func=lambda _a: cmd_suggest()
    )
    ap = sub.add_parser("apply", help="Write suggestions to config.yaml")
    ap.add_argument("--dry-run", action="store_true")
    ap.set_defaults(func=lambda a: cmd_apply(a.dry_run))

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
