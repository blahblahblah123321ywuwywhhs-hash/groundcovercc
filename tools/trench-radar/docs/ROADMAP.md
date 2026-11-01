# Trench Radar — product roadmap

NFA. Educational tooling only — not financial advice, not auto-buy.

## North star

**Help you notice when trench conditions + context are worth a look**, then **get sharper over time from your own labels** — not “call 100x.”

---

## Phase 0 — Done (today)

| Piece | Status |
|-------|--------|
| PumpDev launch stream | ✅ |
| J7 narrative + optional KOL watch | ✅ |
| Dev wallet + meta spam (poo wave) | ✅ (config) |
| Mac menu bar + Python backend | ✅ |
| Runner **score** (weights in YAML) | ✅ |
| `signals.jsonl` feature log | ✅ |
| Grey/red overlay + notification fallback | ✅ |
| Chrome for Dex/Axiom | ✅ |

---

## Phase 1 — Personal feedback loop (now)

**Goal:** Turn your judgment into better weights — no GPU, no cloud.

| Task | Tool / file |
|------|-------------|
| Label mints after the fact | `labels.jsonl` via `tune_runner.py label …` |
| See what separated good vs bad | `tune_runner.py report` |
| Get suggested weight + threshold tweaks | `tune_runner.py suggest` |
| Apply suggestions to `config.yaml` | `tune_runner.py apply` (optional) |

**Success metric:** After ~30–50 labels, alerts feel **less spammy** and **more aligned** with what you would have opened anyway.

**Not exponential yet** — linear improvement from your data.

---

## Phase 2 — Small learned model (next code milestone)

**Goal:** Load a **`runner_model.json`** trained from `signals.jsonl` + `labels.jsonl`.

| Item | Plan |
|------|------|
| Model | Logistic regression or lightweight gradient descent (stdlib / optional `numpy`) |
| Input | Same features as today |
| Output | `P(good)` blended with rule score: `final = 0.5 * rule + 0.5 * model` |
| Retrain | `tune_runner.py train` → writes `runner_model.json` |
| Radar | `runner.use_model: true` in config |

**Success metric:** Model beats fixed weights on a **holdout** set of your labels (report precision/recall in CLI).

**Still not exponential** — improves in **steps** each time you label + retrain.

---

## Phase 3 — Richer features (needs more data sources)

**Goal:** Better “runner-ish” proxy without claiming certainty.

| Feature | Source |
|---------|--------|
| Early volume / liquidity | Dexscreener public API (rate limits) |
| Holder concentration | On-chain RPC / indexer |
| Dev history | Your `dev.wallets` + past mints |
| Bonding curve progress | Pump portal / RPC |
| Social velocity | J7 KOL timestamps (partial) |

Each source adds **ops burden** (keys, rate limits, cost). Add one at a time.

---

## Phase 4 — “Exponential” learning (realistic version)

True exponential improvement only happens with:

1. **Automated outcome labels** — e.g. “mint hit +X% within 15m” from price feed (you define X, timeframe, and accept false positives).
2. **Continuous retrain** — daily job: new signals + outcomes → new model version.
3. **Versioned models** — rollback when market regime changes.

This is **possible**, not fantasy — it is how prop shops tune alerts — but it is a **product**, not a script tweak. Expect months, labeled data volume, and constant maintenance.

**Honest ceiling:** Markets shift; a model from October memes may fail in December. “Exponential” = **compounding data + retrain discipline**, not magic accuracy.

---

## Explicit non-goals (for Trench Radar)

| Non-goal | Why |
|----------|-----|
| Auto-buy / sniper | Different liability, wallet security, MEV, rugs |
| Official Axiom/J7 API guarantees | Unofficial feeds only |
| Promising 100x detection | Misleading; NFA |

---

## MEV bot — separate lane (see README note)

**Not part of this roadmap.** See `docs/MEV-REALITY.md` for why it is a different engineering and risk class from radar.

If GroundCover ever adds **your own** execution, that is a **wallet + RPC + Jito** project, not an extension of `radar.py`.

---

## Suggested order of work (you)

1. Run radar with `runner` + `log_signals: true` for a week.
2. Label 20–50 mints (`tune_runner.py label …`).
3. `tune_runner.py suggest` → `apply` → toggle radar.
4. Repeat weekly.
5. When labels > ~100, implement Phase 2 `train` (or ask to wire it in).
