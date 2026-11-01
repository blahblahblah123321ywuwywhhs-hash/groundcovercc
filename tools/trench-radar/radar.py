#!/usr/bin/env python3
"""
Trench Radar — Mac alert layer for trenching (NFA, educational).

- Pulse proxy: counts new pump.fun creates (PumpDev WS), alerts when rate spikes.
- J7: listens to J7 Tracker Socket.IO feed for configured handles + OG keywords.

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
from dataclasses import dataclass
from pathlib import Path

import socketio
import yaml
from websocket import WebSocketApp

from overlay import RedAlertOverlay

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
    subprocess.run(
        ["afplay", "/System/Library/Sounds/Basso.aiff"],
        check=False,
        capture_output=True,
    )


def open_url(url: str) -> None:
    subprocess.run(["open", url], check=False)


@dataclass
class AlertState:
    last_pulse: float = 0.0
    last_j7: float = 0.0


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
        self._create_lock = threading.Lock()

    def _cooldown_ok(self, kind: str, seconds: int) -> bool:
        now = time.time()
        if kind == "pulse":
            if now - self.state.last_pulse < seconds:
                return False
            self.state.last_pulse = now
            return True
        if now - self.state.last_j7 < seconds:
            return False
        self.state.last_j7 = now
        return True

    def _open_dexscreener(
        self,
        actions: dict,
        *,
        mint: str | None = None,
        search: str | None = None,
    ) -> None:
        ds = actions.get("dexscreener") or {}
        if not ds.get("enabled", False):
            return
        chain = ds.get("chain", "solana")
        urls: list[str] = []
        if mint:
            urls.append(f"https://dexscreener.com/{chain}/{mint}")
        if search:
            q = urllib.parse.quote(search.strip())
            urls.append(f"https://dexscreener.com/search?q={q}")
        if not urls and ds.get("open_new_pairs"):
            urls.append(
                ds.get(
                    "new_pairs_url",
                    "https://dexscreener.com/?rankBy=createdAt&order=desc&chainIds=solana",
                )
            )
        for url in urls:
            threading.Thread(target=open_url, args=(url,), daemon=True).start()

    def fire(
        self,
        title: str,
        message: str,
        kind: str,
        cooldown: int,
        *,
        mint: str | None = None,
        search: str | None = None,
    ) -> None:
        if not self._cooldown_ok(kind, cooldown):
            print(f"[skip cooldown] {title}: {message[:80]}...")
            return
        print(f"\n*** ALERT *** {title}\n{message}\n")
        actions = self.cfg.get("actions", {})
        if actions.get("play_sound", True):
            threading.Thread(target=mac_sound, daemon=True).start()
        if actions.get("open_axiom_pulse"):
            url = actions.get("axiom_pulse_url", "https://axiom.trade/pulse")
            threading.Thread(target=open_url, args=(url,), daemon=True).start()
        self._open_dexscreener(actions, mint=mint, search=search)
        self.overlay.show(title, message)

    # --- PumpDev new token stream ---
    def start_pump_stream(self) -> None:
        pc = self.cfg.get("pulse", {})
        if not pc.get("enabled", True):
            return

        window_sec = int(pc.get("window_minutes", 10)) * 60
        threshold = int(pc.get("threshold", 50))
        cooldown = int(pc.get("cooldown_seconds", 120))

        def on_message(_ws: WebSocketApp, raw: str) -> None:
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                return
            if msg.get("txType") != "create":
                return
            now = time.time()
            with self._create_lock:
                self.create_times.append(now)
                cutoff = now - window_sec
                while self.create_times and self.create_times[0] < cutoff:
                    self.create_times.popleft()
                count = len(self.create_times)
            if count >= threshold:
                sym = msg.get("symbol") or "?"
                mint = msg.get("mint") or msg.get("tokenAddress")
                self.fire(
                    "PULSE SPIKE",
                    f"{count} new pump.fun launches in the last {window_sec // 60} min "
                    f"(threshold {threshold}). Latest: ${sym}\n"
                    "Check Axiom Pulse / Dex by date + MC — NFA.",
                    "pulse",
                    cooldown,
                    mint=mint if isinstance(mint, str) else None,
                )

        def on_open(ws: WebSocketApp) -> None:
            ws.send(json.dumps({"method": "subscribeNewToken"}))
            print("[pumpdev] subscribed subscribeNewToken")

        def run_ws() -> None:
            while True:
                try:
                    ws = WebSocketApp(
                        "wss://pumpdev.io/ws",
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
            if handle not in handles:
                return
            text = (tweet.get("text") or "").lower()
            if not keywords:
                print(f"[j7] @{handle}: {(tweet.get('text') or '')[:120]}… (no og_keywords — no alert)")
                return
            for kw in keywords:
                if kw in text:
                    self.fire(
                        "J7 — OG NARRATIVE HIT",
                        f"@{handle} mentioned “{kw}”.\n"
                        f"Tweet: {(tweet.get('text') or '')[:220]}\n"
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
        self.start_pump_stream()
        self.start_j7()
        while True:
            time.sleep(3600)


def main() -> None:
    cfg = load_config()
    TrenchRadar(cfg).run()


if __name__ == "__main__":
    main()
