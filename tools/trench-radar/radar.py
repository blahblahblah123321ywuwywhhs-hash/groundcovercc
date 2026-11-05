#!/usr/bin/env python3
"""
Trench Radar — Mac alert layer for trenching (NFA, educational).

- Pulse proxy: counts new pump.fun creates (PumpDev WS), alerts when rate spikes.
- J7: listens to J7 Tracker Socket.IO feed for configured handles + OG keywords.
- KOL watch: optional ping when listed accounts tweet (gauge, not copy-trade).
- Dev watch: known creator wallets + optional “meta spam” (e.g. poo-themed) launch rate.

Does NOT auto-buy. Does NOT official Axiom API. Can open Axiom Pulse in browser.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import threading
import time
import urllib.parse
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path

import socketio
import yaml
from websocket import WebSocketApp

from alert_store import ensure_archive, record_alert, sync_board_jsonl_to_today
from browser_open import open_urls
from browser_urls import alert_urls, mint_alert_urls
from dex_fetch import fetch_token, passes_discover_gate
from dashboard.server import start_dashboard
from overlay import RedAlertOverlay
from kol_wallets import load_kol_wallet_map
from learning_loop import start_learning_loop
from outcome_tracker import start_outcome_tracker
from radar_lifecycle import bootstrap_from_menu_bar, dismiss_overlays, should_alert
from runner_score import RunnerScorer

ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "config.yaml"
ENV_PATH = ROOT / ".env"


def load_config() -> dict:
    if not CONFIG_PATH.exists():
        print(f"Copy config.example.yaml → {CONFIG_PATH}", file=sys.stderr)
        sys.exit(1)
    with CONFIG_PATH.open() as f:
        cfg = yaml.safe_load(f)
    if ENV_PATH.exists():
        for line in ENV_PATH.read_text().splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
    return cfg


def mac_sound() -> None:
    if not should_alert():
        return
    subprocess.run(
        ["afplay", "/System/Library/Sounds/Basso.aiff"],
        check=False,
        capture_output=True,
    )


def mac_notification(title: str, message: str) -> None:
    """Fallback when tk overlay cannot draw (common from menu-bar app subprocess)."""
    if not should_alert():
        return
    safe_t = title.replace('"', "'").replace("\\", "")[:80]
    safe_m = message.replace('"', "'").replace("\\", "").replace("\n", " ")[:220]
    script = f'display notification "{safe_m}" with title "{safe_t}" sound name "Basso"'
    subprocess.run(["osascript", "-e", script], check=False, capture_output=True)


def browser_app_from_actions(actions: dict) -> str | None:
    """macOS `open -a` name. None = system default browser."""
    if actions.get("browser_app"):
        return str(actions["browser_app"]).strip() or None
    aliases = {
        "default": None,
        "system": None,
        "chrome": "Google Chrome",
        "google chrome": "Google Chrome",
        "brave": "Brave Browser",
        "safari": "Safari",
        "firefox": "Firefox",
    }
    raw = str(actions.get("browser", "chrome")).strip()
    if not raw:
        return None
    key = raw.lower()
    if key in aliases:
        return aliases[key]
    return raw


@dataclass
class AlertState:
    last_alert: dict[str, float] = field(default_factory=dict)


def merged_actions(cfg: dict) -> dict:
    actions = dict(cfg.get("actions", {}) or {})
    discover = cfg.get("discover", {}) or {}
    for key in (
        "play_sound",
        "smart_browser",
        "browser_min_score",
        "browser",
        "dexscreener",
    ):
        if key in discover and key not in actions:
            actions[key] = discover[key]
    return actions


class TrenchRadar:
    def __init__(self, cfg: dict) -> None:
        self.cfg = cfg
        self.state = AlertState()
        ov = cfg.get("overlay", {})
        self.overlay = RedAlertOverlay(
            alpha=float(ov.get("alpha", 0.45)),
            auto_dismiss_seconds=int(ov.get("auto_dismiss_seconds", 8)),
        )
        self.create_times: deque[float] = deque()
        self.meta_times: deque[float] = deque()
        self._create_lock = threading.Lock()
        self._meta_lock = threading.Lock()
        self.browser_app = browser_app_from_actions(merged_actions(cfg))
        dev = cfg.get("dev", {}) or {}
        self._dev_wallets = {
            w.strip() for w in dev.get("wallets", []) if isinstance(w, str) and w.strip()
        }
        self._meta_keywords = [
            k.lower() for k in dev.get("meta_keywords", []) if isinstance(k, str) and k.strip()
        ]
        self.runner = RunnerScorer(cfg, self._meta_keywords)
        self._kol_wallets = load_kol_wallet_map(cfg)
        self._kol_addrs = set(self._kol_wallets.keys())
        kb = cfg.get("kol_buy", {}) or {}
        self._kol_buy_cooldown = int(kb.get("cooldown_seconds", 60))
        self._kol_min_sol = float(kb.get("min_sol_amount", 0.03))

    def reload_from_disk(self) -> None:
        self.cfg = load_config()
        self.browser_app = browser_app_from_actions(merged_actions(self.cfg))
        self.runner = RunnerScorer(self.cfg, self._meta_keywords)
        self._kol_wallets = load_kol_wallet_map(self.cfg)
        self._kol_addrs = set(self._kol_wallets.keys())
        kb = self.cfg.get("kol_buy", {}) or {}
        self._kol_buy_cooldown = int(kb.get("cooldown_seconds", 60))
        self._kol_min_sol = float(kb.get("min_sol_amount", 0.03))
        print("[radar] reloaded config + runner model", flush=True)

    def _cooldown_ok(self, kind: str, seconds: int) -> bool:
        now = time.time()
        last = self.state.last_alert
        if now - last.get(kind, 0.0) < seconds:
            return False
        last[kind] = now
        return True

    def _open_alert_urls(
        self,
        actions: dict,
        urls: list[str],
    ) -> None:
        browser = self.browser_app
        seen: set[str] = set()
        ordered: list[str] = []
        for url in urls[:2]:
            if url in seen:
                continue
            seen.add(url)
            ordered.append(url)
            print(f"[browser] {url}")
        if ordered:
            open_urls(ordered, browser)

    def _should_open_browser(self, score: int | None) -> bool:
        actions = merged_actions(self.cfg)
        if not actions.get("smart_browser", False):
            return True
        if score is None:
            return True
        return score >= int(actions.get("browser_min_score", 62))

    def fire(
        self,
        title: str,
        message: str,
        kind: str,
        cooldown: int,
        *,
        mint: str | None = None,
        search: str | None = None,
        symbol: str | None = None,
        score: int | None = None,
        features: dict | None = None,
    ) -> None:
        if not self._cooldown_ok(kind, cooldown):
            print(f"[skip cooldown] {title}: {message[:80]}...")
            return
        live = should_alert()
        tag = "ALERT" if live else "ALERT (silent — logging only)"
        print(f"\n*** {tag} *** {title}\n{message}\n")
        actions = merged_actions(self.cfg)
        dash = self.cfg.get("dashboard", {}) or {}
        discover = self.cfg.get("discover", {}) or {}
        chain = (actions.get("dexscreener") or {}).get("chain", "solana")
        snap = None
        browser_skip_reason: str | None = None
        urls: list[str] = []

        open_browser = live and self._should_open_browser(score)
        if open_browser and mint:
            snap = fetch_token(mint, chain)
            urls = mint_alert_urls(actions, mint, snap=snap)
            if discover.get("enforce_tx_gate", False):
                ok, reason = passes_discover_gate(snap, discover)
                if not ok:
                    open_browser = False
                    browser_skip_reason = reason
                    urls = []
                    print(f"[browser] skipped — {reason}")
        elif open_browser:
            urls = alert_urls(actions, mint=None, search=search, symbol=symbol)
        elif mint and not snap:
            snap = fetch_token(mint, chain)

        record_alert(
            kind=kind,
            title=title,
            message=message,
            mint=mint,
            search=search,
            symbol=symbol,
            score=score,
            features=features,
            enrich_dex=bool(dash.get("enrich_dex", True)),
            chain=chain,
            dex_at_alert=snap,
            browser_skipped=browser_skip_reason
            if browser_skip_reason
            else (None if live else "silent mode"),
            silent=not live,
        )
        if live and not open_browser and not browser_skip_reason and score is not None:
            print(f"[browser] skipped (score={score}, smart_browser on)")
        if not live:
            return
        if actions.get("play_sound", True):
            threading.Thread(target=mac_sound, daemon=True).start()
        if open_browser and urls:
            self._open_alert_urls(actions, urls)
        self.overlay.show(
            title,
            message,
            open_url=None,
            browser_app=self.browser_app,
        )
        ov = self.cfg.get("overlay", {})
        if ov.get("mac_notification_fallback", True):
            threading.Thread(
                target=mac_notification, args=(title, message), daemon=True
            ).start()

    def _maybe_kol_buy(self, msg: dict) -> None:
        if not self._kol_addrs:
            return
        trader = msg.get("traderPublicKey")
        if not isinstance(trader, str) or trader not in self._kol_addrs:
            return
        mint = msg.get("mint")
        if not isinstance(mint, str):
            return
        sol = msg.get("solAmount")
        if sol is None:
            sol = msg.get("quoteAmount")
        if sol is None:
            sol = msg.get("quoteAmountRaw")
        try:
            sol_f = float(sol or 0)
            if sol_f > 1000 and msg.get("quoteAmountRaw"):
                sol_f = float(msg["quoteAmountRaw"]) / 1e9
        except (TypeError, ValueError):
            sol_f = 0.0
        if sol_f < self._kol_min_sol:
            return
        meta = self._kol_wallets.get(trader, {})
        name = meta.get("name") or trader[:8]
        handle = meta.get("handle") or ""
        sym = msg.get("symbol") or msg.get("name") or "?"
        label = f"{name} {handle}".strip()
        self.fire(
            "KOL WALLET BUY",
            f"{label} bought ~{sol_f:.3f} SOL on ${sym}\n"
            f"Wallet {trader[:12]}… — gauge only, not copy-trade — NFA.",
            "kol_buy",
            self._kol_buy_cooldown,
            mint=mint,
            search=label,
            symbol=str(sym),
        )

    def _on_pump_create(self, msg: dict) -> None:
        pc = self.cfg.get("pulse", {})
        window_sec = int(pc.get("window_minutes", 10)) * 60
        threshold = int(pc.get("threshold", 50))
        cooldown = int(pc.get("cooldown_seconds", 120))
        use_runner = self.runner.enabled
        runner_cd = self.runner.cooldown if use_runner else cooldown

        now = time.time()
        with self._create_lock:
            self.create_times.append(now)
            cutoff = now - window_sec
            while self.create_times and self.create_times[0] < cutoff:
                self.create_times.popleft()
            count = len(self.create_times)
        sym = msg.get("symbol") or msg.get("name") or "?"
        sym_l = str(sym).lower()
        mint = msg.get("mint") or msg.get("tokenAddress")
        mint_s = mint if isinstance(mint, str) else None
        creator = (
            msg.get("traderPublicKey")
            or msg.get("creator")
            or msg.get("creatorAddress")
        )
        if isinstance(creator, str):
            self._maybe_dev_launch(creator, sym, mint_s)
        if self._meta_keywords:
            self._maybe_meta_spike(sym_l, sym, mint_s)

        creator_s = creator if isinstance(creator, str) else None
        if use_runner:
            ev = self.runner.ingest(symbol=str(sym), mint=mint_s, creator=creator_s)
            if ev.tier == "watch":
                print(
                    f"[runner watch] score={ev.score} "
                    f"launches={int(ev.features.get('launches', 0))} "
                    f"clean={ev.features.get('clean_ratio', 0):.2f} "
                    f"latest=${sym}"
                )
            elif ev.tier in ("alert", "strong"):
                title = (
                    "RUNNER GAUGE — STRONG"
                    if ev.tier == "strong"
                    else "RUNNER GAUGE — ALERT"
                )
                f = ev.features
                self.fire(
                    title,
                    f"Score {ev.score}/100 "
                    f"(rule {int(f.get('rule_score', ev.score))}"
                    f"{', model ' + str(int(f.get('model_score', 0))) if f.get('model_score') is not None else ''}).\n"
                    f"{int(f.get('launches', 0))} launches / {window_sec // 60}m · "
                    f"recent {int(f.get('recent_launches', 0))} · "
                    f"unique {int(f.get('unique_symbols', 0))} · "
                    f"clean ratio {f.get('clean_ratio', 0):.0%}\n"
                    f"Latest: ${sym} — look for **date + MC + holder quality**, not 100x — NFA.",
                    "runner",
                    runner_cd,
                    mint=mint_s,
                    symbol=str(sym),
                    score=ev.score,
                    features=f,
                )
        elif count >= threshold:
            self.fire(
                "PULSE SPIKE",
                f"{count} new pump.fun launches in the last {window_sec // 60} min "
                f"(threshold {threshold}). Latest: ${sym}\n"
                "Check Axiom Pulse / Dex by date + MC — NFA.",
                "pulse",
                cooldown,
                mint=mint_s,
            )

    # --- PumpDev: launches + KOL wallet buys ---
    def start_pump_stream(self) -> None:
        pc = self.cfg.get("pulse", {})
        kol_on = bool(self._kol_addrs)
        if not pc.get("enabled", True) and not kol_on:
            return

        def on_message(_ws: WebSocketApp, raw: str) -> None:
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                return
            typ = msg.get("type")
            if typ:
                code = msg.get("code") or msg.get("status") or typ
                if typ in ("error", "notice") or code in (
                    "SUBSCRIPTION_LIMIT",
                    "ACCOUNT_SUBSCRIBE_NORMALIZED",
                ):
                    print(f"[pumpdev] {typ}: {code} — {msg.get('message', '')[:200]}", flush=True)
                elif typ == "subscribed" and msg.get("method") == "subscribeAccountTrade":
                    keys = msg.get("keys") or []
                    print(f"[pumpdev] KOL wallets live on feed: {len(keys)}", flush=True)
                elif typ == "auth":
                    print(
                        f"[pumpdev] auth {msg.get('status')} tier={msg.get('tier', '?')}",
                        flush=True,
                    )
                return
            tx = msg.get("txType")
            if tx == "create":
                if pc.get("enabled", True):
                    self._on_pump_create(msg)
            elif tx == "buy":
                self._maybe_kol_buy(msg)

        def _kol_subscribe_keys() -> list[str]:
            kb = self.cfg.get("kol_buy", {}) or {}
            cap = int(kb.get("max_wallet_subscriptions", 0))
            if cap <= 0:
                cap = 25 if os.environ.get("PUMPDEV_API_KEY") else 5
            priority = [str(a).strip() for a in (kb.get("priority_wallets") or []) if a]
            ordered: list[str] = []
            seen: set[str] = set()
            for a in priority:
                if a in self._kol_addrs and a not in seen:
                    ordered.append(a)
                    seen.add(a)
            for a in sorted(self._kol_addrs):
                if a not in seen:
                    ordered.append(a)
                    seen.add(a)
            return ordered[:cap]

        def on_open(ws: WebSocketApp) -> None:
            api_key = os.environ.get("PUMPDEV_API_KEY", "").strip()
            if api_key:
                ws.send(json.dumps({"method": "auth", "key": api_key}))
            if pc.get("enabled", True):
                ws.send(json.dumps({"method": "subscribeNewToken"}))
                print("[pumpdev] subscribed subscribeNewToken")
            if self._kol_addrs:
                keys = _kol_subscribe_keys()
                batch_size = min(
                    int((self.cfg.get("kol_buy", {}) or {}).get("subscribe_batch_size", 25)),
                    25,
                )
                for i in range(0, len(keys), batch_size):
                    batch = keys[i : i + batch_size]
                    ws.send(
                        json.dumps(
                            {"method": "subscribeAccountTrade", "keys": batch}
                        )
                    )
                total = len(self._kol_addrs)
                print(
                    f"[pumpdev] subscribeAccountTrade — {len(keys)}/{total} KOL wallets "
                    f"(PumpDev cap; set PUMPDEV_API_KEY for 25+)",
                    flush=True,
                )

        ws_url = "wss://pumpdev.io/ws"
        api_key = os.environ.get("PUMPDEV_API_KEY", "").strip()
        if api_key:
            ws_url = f"wss://pumpdev.io/ws?key={urllib.parse.quote(api_key)}"

        def run_ws() -> None:
            while True:
                try:
                    ws = WebSocketApp(
                        ws_url,
                        on_open=on_open,
                        on_message=on_message,
                        on_error=lambda _w, e: print("[pumpdev] error", e),
                        on_close=lambda _w, *_: print("[pumpdev] closed, reconnecting…"),
                    )
                    ws.run_forever(ping_interval=20, ping_timeout=10)
                except Exception as e:
                    print("[pumpdev] crash", e)
                time.sleep(3)

        threading.Thread(target=run_ws, daemon=True).start()

    def _maybe_dev_launch(self, creator: str, symbol: str, mint: str | None) -> None:
        dc = self.cfg.get("dev", {}) or {}
        if not dc.get("enabled", True) or not self._dev_wallets:
            return
        if creator not in self._dev_wallets:
            return
        cooldown = int(dc.get("cooldown_seconds", 90))
        self.fire(
            "DEV WALLET LAUNCH",
            f"Watched dev {creator[:8]}… launched ${symbol}.\n"
            "Check history / bundler / prior rugs on Dex — NFA.",
            "dev",
            cooldown,
            mint=mint,
        )

    def _maybe_meta_spike(self, sym_l: str, symbol: str, mint: str | None) -> None:
        dc = self.cfg.get("dev", {}) or {}
        if not dc.get("enabled", True) or not self._meta_keywords:
            return
        if not any(kw in sym_l for kw in self._meta_keywords):
            return
        window_sec = int(dc.get("meta_window_minutes", 5)) * 60
        threshold = int(dc.get("meta_threshold", 20))
        cooldown = int(dc.get("meta_cooldown_seconds", 180))
        now = time.time()
        with self._meta_lock:
            self.meta_times.append(now)
            cutoff = now - window_sec
            while self.meta_times and self.meta_times[0] < cutoff:
                self.meta_times.popleft()
            count = len(self.meta_times)
        if count < threshold:
            return
        kws = ", ".join(self._meta_keywords[:5])
        self.fire(
            "META SPAM (DEV POO WAVE)",
            f"{count} launches matching [{kws}] in {window_sec // 60} min "
            f"(threshold {threshold}). Latest: ${symbol}\n"
            "Crowded meta — extra skepticism on new CAs — NFA.",
            "dev_meta",
            cooldown,
            mint=mint,
        )

    # --- J7 Socket.IO ---
    def start_j7(self) -> None:
        jc = self.cfg.get("j7", {})
        if not jc.get("enabled", True):
            return
        jwt = os.environ.get("J7_JWT", "").strip()
        if not jwt:
            print("[j7] disabled: set J7_JWT in tools/trench-radar/.env", file=sys.stderr)
            return

        host = jc.get("host", "https://nyc.j7tracker.io")
        handles = {h.lower() for h in jc.get("handles", ["elonmusk"])}
        keywords = [k.lower() for k in jc.get("og_keywords", []) if k.strip()]
        cooldown = int(jc.get("cooldown_seconds", 60))
        kol = jc.get("kol", {}) or {}
        kol_enabled = kol.get("enabled", False)
        kol_handles = {h.lower() for h in kol.get("handles", []) if isinstance(h, str)}
        kol_full_alert = kol.get("full_alert", False)
        kol_cooldown = int(kol.get("cooldown_seconds", 300))

        sio = socketio.Client(reconnection=True, reconnection_attempts=0)

        @sio.event
        def connect() -> None:
            print("[j7] connected")
            sio.emit("user_connected", jwt)

        @sio.event
        def connect_error(data) -> None:
            print("[j7] connect_error", data)

        def handle_tweet(tweet: dict) -> None:
            author = tweet.get("author") or {}
            handle = (author.get("handle") or author.get("username") or "").lower()
            text_raw = tweet.get("text") or ""
            text = text_raw.lower()

            if kol_enabled and handle in kol_handles:
                snippet = text_raw[:220].replace("\n", " ")
                if kol_full_alert:
                    self.fire(
                        "KOL TWEET",
                        f"@{handle}: {snippet}\n"
                        "Gauge only — not a buy signal — NFA.",
                        "kol",
                        kol_cooldown,
                        search=handle,
                    )
                else:
                    print(f"[kol] @{handle}: {snippet[:160]}…")
                self.runner.note_kol_activity()

            if handle not in handles:
                return
            if not keywords:
                print(f"[j7] @{handle}: {text_raw[:120]}… (no og_keywords — no alert)")
                return
            for kw in keywords:
                if kw in text:
                    self.fire(
                        "J7 — OG NARRATIVE HIT",
                        f"@{handle} mentioned “{kw}”.\n"
                        f"Tweet: {text_raw[:220]}\n"
                        "Verify CA by date + MC on Dex — NFA.",
                        "j7",
                        cooldown,
                        search=kw,
                    )
                    return

        @sio.on("tweet")
        def on_tweet(tweet) -> None:
            handle_tweet(tweet)

        @sio.on("tweet_update")
        def on_tweet_update(tweet) -> None:
            handle_tweet(tweet)

        def run_sio() -> None:
            while True:
                try:
                    sio.connect(
                        host,
                        transports=["websocket"],
                        auth={"token": jwt},
                        wait_timeout=20,
                    )
                    sio.wait()
                except Exception as e:
                    print("[j7] reconnect after", e)
                    time.sleep(5)

        threading.Thread(target=run_sio, daemon=True).start()

    def run(self) -> None:
        print("Trench Radar running. Ctrl+C to quit. NFA — not financial advice.")
        dash = self.cfg.get("dashboard", {}) or {}
        if dash.get("enabled", True):
            host = str(dash.get("host", "0.0.0.0"))
            port = int(dash.get("port", 8765))
            start_dashboard(host, port)
        self.start_pump_stream()
        self.start_j7()
        start_learning_loop(self.cfg, radar=self)
        start_outcome_tracker(self.cfg)
        while True:
            time.sleep(3600)


def main() -> None:
    try:
        os.setsid()
    except OSError:
        pass
    bootstrap_from_menu_bar()
    cfg = load_config()
    ensure_archive(cfg)
    if (cfg.get("archive") or {}).get("trim_jsonl_daily", True):
        n = sync_board_jsonl_to_today()
        if n is not None and n >= 0:
            print(f"[archive] board file = today only ({n} alerts); DB keeps full history", flush=True)
    try:
        TrenchRadar(cfg).run()
    finally:
        dismiss_overlays()
        from radar_lifecycle import clear_pid

        clear_pid()


if __name__ == "__main__":
    main()
