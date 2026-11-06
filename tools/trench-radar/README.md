# Trench Radar (Mac)

Local alert overlay for trenching — **not** auto-buy, **not** official Axiom/J7 support. **NFA.**

## What it does

| Signal | How | Red screen + optional sound |
|--------|-----|-----------------------------|
| **Pulse spike** | Counts new **pump.fun** creates via [PumpDev](https://pumpdev.io/data-api) WebSocket (proxy for “lots of new pairs”) | When ≥ `threshold` in `window_minutes` |
| **J7 OG narrative** | [J7 Tracker](https://docs.j7tracker.io/docs/feed) Socket.IO `tweet` / `tweet_update` | When `@handle` tweet contains an `og_keywords` substring |
| **KOL watch** | Same J7 feed, `j7.kol.handles` | Log-only by default; optional `full_alert` (sound + browser) |
| **Dev wallet** | PumpDev `create` events | When `traderPublicKey` is in `dev.wallets` |
| **Meta spam** | PumpDev creates whose symbol/name matches `dev.meta_keywords` | When count ≥ `meta_threshold` in `meta_window_minutes` (e.g. poo coins) |

On alert: fullscreen **red wash**, macOS sound, optional **`open`** Axiom Pulse in browser.

## What it does NOT do

- No official **Axiom Pulse API** (Axiom has no public API; use their site + your eyes).
- No automatic swap / buy.
- No “this is the OG coin” — only **keyword / rate** hints; you still pick CA by **date + MC**.
- J7 JWT in your `.env` is sensitive; unofficial automation may violate platform ToS — use at your own risk.

## Setup

```bash
cd tools/trench-radar
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp config.example.yaml config.yaml
cp .env.example .env   # optional stub
```

### Secrets (use this file — it persists)

Put API keys in **`secrets.local.env`** (gitignored). Radar loads it **after** `.env` and it **wins**. Agents/templates should not touch this file.

```bash
# tools/trench-radar/secrets.local.env
J7_JWT=eyJ...
PUMPDEV_API_KEY=pk_...
```

### J7 JWT

1. Log in at [j7tracker.com](https://www.j7track.com/) in Chrome.
2. DevTools → Application → look for session/JWT (or Network tab on websocket — `auth.token`).
3. Put in **`secrets.local.env`**: `J7_JWT=eyJ...`

Docs: [Connect to feed](https://docs.j7tracker.io/docs/feed)

### OG keywords

Edit `config.yaml` → `j7.og_keywords` with phrases from old narratives (pet name, coin name, etc.).  
Example: Elon tweeted about a dog name in July → add that string; alert when it appears again.

### Pulse threshold

Default **50** new creates in **10** minutes. Tune for your market (slow day vs manic day).

## Run

```bash
source .venv/bin/activate
python radar.py
```

## Browser dashboard (local IP in URL)

With Radar ON, open:

- **This Mac:** `http://127.0.0.1:8765`
- **Phone / other device on same Wi‑Fi:** `http://<your-LAN-IP>:8765` (shown in terminal as `[dashboard]` and on the page header)

Shows **today’s alerts**: narrative, score, Dex **liquidity / volume / age**, your **labels**. Data is saved to `alerts.jsonl` for training.

Dashboard-only (no radar): `python dashboard/server.py`

**Smarter Chrome:** `actions.smart_browser: true` + `browser_min_score` — skips opening tabs on low scores; still alerts + dashboard.

Keep **Axiom** on another monitor; radar only **opens** Pulse URL if `actions.open_axiom_pulse: true`.

## What opens in Chrome (on any full alert)

When `fire()` runs (pulse, J7 keyword hit, dev wallet, meta spam, or KOL with `full_alert: true`):

1. **Sound** — if `actions.play_sound`
2. **Axiom Pulse** — if `actions.open_axiom_pulse`
3. **Dexscreener** — if `actions.dexscreener.enabled`:
   - **Pulse spike:** token page `/solana/{mint}` when mint is in the WS message; else **new pairs** list if `open_new_pairs: true`
   - **J7 / KOL:** search `?q=` keyword or handle
   - **Dev / meta:** token page when mint is present
4. **Red overlay** + Mac **notification banner** (fallback if tk fails)

So yes — your last hit was almost certainly **pulse spike** (many new pump.fun launches in the window), not “one random pair.”

## Dexscreener

Enable in `config.yaml` under `actions.dexscreener` (see `config.example.yaml`). On alert, opens Dex in the browser (token page, search, or new Solana pairs list). No API key.

### KOL + dev blocks

Copy `kol` and `dev` sections from `config.example.yaml`. Add dev wallet pubkeys from Solscan/Axiom. Tune `meta_keywords` / `meta_threshold` for poo-meta waves.

## Roadmap + learning loop

- **`docs/NORTH-STAR.md`** — ultimate goal (~1×20/day + ~3×, sharpen over time).
- **`docs/ROADMAP.md`** — phases from alerts → labels → model → future pickiness.
- **`tune_runner.py`** — after you trade/watch, label mints and nudge weights:

```bash
cd tools/trench-radar && source .venv/bin/activate
python tune_runner.py label <MINT> good --note "volume held"
python tune_runner.py report
python tune_runner.py suggest
python tune_runner.py apply   # optional: writes config.yaml
python tune_runner.py train   # Phase 2 → runner_model.json
# then config.yaml: runner.use_model: true
```

- **`docs/MEV-REALITY.md`** — why an MEV bot is not “radar with extra steps.”

## Menu bar app (no Terminal)

See **`macos/README-XCODE.md`** — Xcode menu bar toggle runs `radar.py` in the background.

## Layout tip (manual)

Same as streamers: J7 feed left, Axiom/terminal right — this script doesn’t embed Axiom, it **alerts** you to look.

## Files

- `radar.py` — main loop  
- `overlay.py` — red fullscreen (tkinter)  
- `config.yaml` — your settings (gitignored)  
- `.env` — `J7_JWT` (gitignored)
