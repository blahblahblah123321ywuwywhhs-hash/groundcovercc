# Trench Radar — product roadmap

NFA. Educational tooling only — not financial advice, not auto-buy.

## North star

**Full statement:** [`docs/NORTH-STAR.md`](NORTH-STAR.md) (ultimate product goal — read this first).

**Summary:** Sharpen the blade each session toward **~1 coin/day that 20×’s** (worth a live alert) and **others that ~3×**, with **fewer junk pings over time** — via logging, outcomes, KOL buys, and retrain. **Future phases 5–7**, not a guarantee. NFA.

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

## Phase 2 — Small learned model ✅ wired

| Item | Status |
|------|--------|
| Train | `python tune_runner.py train` → `runner_model.json` |
| Inference | `runner.use_model: true`, `model_blend: 0.5` in `config.yaml` |
| Metrics | Train / holdout accuracy printed after train |

**Loop:** label → train → toggle radar → repeat weekly.

**Still not exponential** — improves in **steps** each time you label + retrain.

---

## Phase 2b — Browser dashboard ✅

| Item | Status |
|------|--------|
| Local web UI | `http://127.0.0.1:8765` + LAN IP |
| `alerts.jsonl` | Full alert + Dex snapshot for training |
| Smart Chrome | `smart_browser` + `browser_min_score` |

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

## Phase 4 — Closed-loop learning (in progress)

| Item | Status |
|------|--------|
| Auto-label from Dex outcomes | ✅ `learning.auto_label_from_outcomes` |
| Auto-apply weights / auto-train | ✅ `learning.*` in `config.yaml` |
| KOL wallet buy stream | ✅ `kol_buy` + `kol_wallets.yaml` |
| Silent vs live menu | ✅ Mac app ON/OFF |

Still needed for north star: **multi-horizon labels** (3× vs 20×), **alert budget**, precision tracking.

---

## Phase 5 — Multi-horizon outcomes ✅ (started)

| Item | Status |
|------|--------|
| Short / medium / daily horizons | ✅ `outcomes.py` |
| Peak since alert | ✅ `peak_store.py` + `outcome_tracker.py` |
| Dashboard coin-of-day + columns | ✅ |
| Auto-label 3× / 20× | ✅ `learning_loop` |

Tune windows in `config.yaml` → `outcomes.medium` / `daily`.

---

## Phase 6–7 — Toward north star (future)

- **Phase 6:** Daily alert budget + rank (“one coin worth live”).
- **Phase 7:** Model versioning + regime rollback.

See [`NORTH-STAR.md`](NORTH-STAR.md).

**Honest ceiling:** Markets shift; compounding **data + discipline**, not magic accuracy.

---

## Explicit non-goals (for Trench Radar)

| Non-goal | Why |
|----------|-----|
| Auto-buy / sniper | Different liability, wallet security, MEV, rugs |
| Official Axiom/J7 API guarantees | Unofficial feeds only |
| Promising fixed 20×/day | Misleading; north star is **direction**, not guarantee |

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
