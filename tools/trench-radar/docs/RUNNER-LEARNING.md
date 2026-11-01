# Runner gauge vs “AI that learns”

## What we have now

**`runner`** in `config.yaml` is a **weighted score** (0–100), not one hard number like “50 launches.”

It reacts to:

- **Velocity** — how many creates in the window vs your `baseline_launches`
- **Acceleration** — are launches **speeding up** in the last `recent_minutes`?
- **Uniqueness** — many distinct symbols vs copy-paste spam
- **Clean ratio** — share of launches **not** matching `dev.meta_keywords` (poo waves, etc.)
- **KOL boost** — small bump if a `j7.kol` account tweeted in the last 10 minutes

Tiers:

| Score | Behavior |
|-------|----------|
| ≥ `watch_score` | `[runner watch]` line in logs |
| ≥ `alert_score` | Full alert (sound, Chrome, grey/red overlay) |
| ≥ `strong_score` | Same, “STRONG” title |

Tune **`alert_score` up** → fewer, pickier alerts. **Down** → more noise.

Every create appends one line to **`signals.jsonl`** (features + score). That is the seed for learning later.

## What true “gets better over time” needs

A model that **improves** needs a **feedback loop**:

1. **Features at alert time** — we log these in `signals.jsonl`
2. **Your label later** — e.g. “this was worth watching” / “spam” / “runner”
3. **Retrain or adjust weights** — script or ML on those pairs

That is **possible**, but it is **not** magic from static YAML alone. Static weights are **flexible** (you change behavior without code); **learning** needs you (or a bot) to **label outcomes** after the fact.

### Minimal manual loop (no ML yet)

After a session, for mints you care about, append to **`labels.jsonl`**:

```json
{"mint":"So111...", "label":"good", "note":"held volume 5m+"}
{"mint":"AbC...", "label":"spam", "note":"poo clone"}
```

Use **`python tune_runner.py`** — label mints, `report`, `suggest`, `apply`. See **`docs/ROADMAP.md`** for phases through a small trained model.

## Philosophy (NFA)

Radar is **trench weather**, not “this coin 100x.” Good use:

- High score + **you** pick CA by date, MC, holders, dev history
- Low meta / high clean ratio → less poo-coin noise
- J7 + KOL → narrative context, not copy-trade

No config replaces your eyes.
