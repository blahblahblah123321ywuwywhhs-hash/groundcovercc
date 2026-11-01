# Trench Radar (Mac)

Local alert overlay for trenching — **not** auto-buy, **not** official Axiom/J7 support. **NFA.**

## What it does

| Signal | How | Red screen + optional sound |
|--------|-----|-----------------------------|
| **Pulse spike** | Counts new **pump.fun** creates via [PumpDev](https://pumpdev.io/data-api) WebSocket (proxy for “lots of new pairs”) | When ≥ `threshold` in `window_minutes` |
| **J7 OG narrative** | [J7 Tracker](https://docs.j7tracker.io/docs/feed) Socket.IO `tweet` / `tweet_update` | When `@handle` tweet contains an `og_keywords` substring |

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
cp .env.example .env
```

### J7 JWT

1. Log in at [j7tracker.com](https://www.j7track.com/) in Chrome.
2. DevTools → Application → look for session/JWT (or Network tab on websocket — `auth.token`).
3. Put in `.env`: `J7_JWT=eyJ...`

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

Keep **Axiom** on another monitor; radar only **opens** Pulse URL if `actions.open_axiom_pulse: true`.

## Dexscreener

Enable in `config.yaml` under `actions.dexscreener` (see `config.example.yaml`). On alert, opens Dex in the browser (token page, search, or new Solana pairs list). No API key.

## Menu bar app (no Terminal)

See **`macos/README-XCODE.md`** — Xcode menu bar toggle runs `radar.py` in the background.

## Layout tip (manual)

Same as streamers: J7 feed left, Axiom/terminal right — this script doesn’t embed Axiom, it **alerts** you to look.

## Files

- `radar.py` — main loop  
- `overlay.py` — red fullscreen (tkinter)  
- `config.yaml` — your settings (gitignored)  
- `.env` — `J7_JWT` (gitignored)
