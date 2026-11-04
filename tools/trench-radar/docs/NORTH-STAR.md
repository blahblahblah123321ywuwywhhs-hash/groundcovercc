# Trench Radar — ultimate goal (north star)

**Stored intent (Nov 2025):** This is the product direction we are sharpening toward over time — not a promise of returns.

## The goal

**Detect roughly one coin per day that goes on to ~20×**, plus **other alerts that reach ~3×** — with **fewer false positives each week** as the system learns from outcomes.

In plain terms:

- **Quality over volume** — not “alert on everything hot,” but **one high-conviction tape per day** you would have regretted missing, and a **small set of solid ~3×** follow-ups.
- **Sharpen the blade each time** — every alert gets a Dex outcome, auto-label, retrain, and config/model updates so tomorrow’s gate is stricter than today’s.
- **Silent mode when you’re away** — keep logging so the blade keeps sharpening even when you are not watching the screen.

NFA. No auto-buy. Radar **surfaces**; you **decide**.

---

## What “success” looks like (future metrics)

| Metric | Target (aspirational) |
|--------|------------------------|
| **~20× hits** | ~1 mint / day that reaches 20× from alert-time price (within a defined window, e.g. 24h) |
| **~3× hits** | Several / day that clear 3× without spamming hundreds of tabs |
| **Precision** | Rising % of live alerts that hit ≥3×; falling “trash” rate on board |
| **Learning** | Stable uplift in holdout accuracy week-over-week on **your** labels + outcomes |

Windows, thresholds, and “from which price” (alert Dex vs first KOL buy) must be **defined explicitly** in Phase 5 — memes can 20× in minutes then die; a 30s trash label is trench-accurate but **not** the same as a 24h 20× label.

---

## How today’s stack feeds the goal

| Already built | Role toward north star |
|---------------|-------------------------|
| Runner score + `signals.jsonl` | Features at decision time |
| KOL wallet buys (`kol_buy`) | “Smart money entered” signal like Axiom circles |
| Silent OFF + live ON | Data 24/7; pings only when you want |
| Dashboard outcomes (30s → 2× / trash) | Short-lifecycle feedback |
| `learning.*` auto-label / apply / train | Closed loop (Phase 4-lite) |

---

## Future work (not built yet — intentional)

These are the **next engineering bets** to move from “alert weather” to “~1×20 / day”:

### Phase 5 — Multi-horizon outcomes ✅ (started)

- **Short** (30s, 2×): trench trash vs micro-runner — board column `30s:`.
- **Medium** (1h, 3×): training label when cleared — board `1h:`.
- **Daily** (24h, 20×): north-star window — board `24h:`.
- **Peak tracking** — `peaks.jsonl` + poll every `peak_poll_seconds`; dashboard **Coin of day**.
- **Auto-labels** — `learning_loop` uses 3× / 20× / peak (not short trash alone).

Config: `outcomes.short|medium|daily` in `config.yaml`. Phase 6 (alert budget) not built yet.

### Phase 6 — Pickiness mode (“one good call”)

- **`alert_budget`** — max N **live** alerts per day; rank by blended score + KOL + model.
- **`min_score` drift** — auto-raise `alert_score` when trash rate > X%.
- **Daily digest** — single “best runner” row + optional manual promote to live.

### Phase 7 — Regime safety

- Versioned `runner_model.json`; rollback when 7-day precision drops.
- Separate models for “KOL buy” vs “runner heat” vs “J7 narrative.”

---

## What we will not claim

- Guaranteed 20× or daily profit.
- Replacement for chart, holders, dev history, or your judgment.
- Copy-trade or sniper execution (see `docs/MEV-REALITY.md`).

---

## One-line reminder for contributors

> **One ~20×/day worth seeing live, several ~3×, blade sharper every session — logged silently, loud only when it matters.**
