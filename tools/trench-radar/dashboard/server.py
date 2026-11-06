"""Local browser dashboard — open http://127.0.0.1:PORT or http://<LAN-IP>:PORT."""

from __future__ import annotations

import json
import socket
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

from accuracy_stats import compute_accuracy
from alert_store import alerts_for_day, ensure_archive, load_alerts, load_radar_config, rank_runners
from coin_archive import find_og_matches
from learning_status import get_self_correction_status
from dex_fetch import fetch_token

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
BOARD_API = 3


def _board_meta(port: int) -> dict[str, Any] | None:
    import urllib.error
    import urllib.request

    try:
        with urllib.request.urlopen(
            f"http://127.0.0.1:{port}/api/meta",
            timeout=2.5,
        ) as resp:
            return json.loads(resp.read().decode())
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
        return None


def _kill_listeners_on_port(port: int) -> None:
    import subprocess

    try:
        pids = subprocess.check_output(
            ["lsof", "-ti", f":{port}"],
            text=True,
            stderr=subprocess.DEVNULL,
        ).strip()
    except (subprocess.CalledProcessError, FileNotFoundError):
        return
    for pid in pids.split():
        if pid.isdigit():
            subprocess.run(["kill", pid], check=False)


def guess_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except OSError:
        return "127.0.0.1"


def _coin_of_day_from_runners(runners: list[dict]) -> dict | None:
    best: dict | None = None
    best_peak = 0.0
    for r in runners:
        if not r.get("mint"):
            continue
        peak = float(r.get("peak_mult") or 0)
        daily = (r.get("outcomes") or {}).get("daily") or {}
        score = max(peak, float(daily.get("mult") or 0))
        if score > best_peak:
            best_peak = score
            best = r
    if not best:
        return None
    return {
        "mint": best.get("mint"),
        "symbol": best.get("symbol"),
        "peak_mult": best.get("peak_mult"),
        "peak_tier": best.get("peak_tier"),
        "lifetime_label": best.get("lifetime_label"),
        "outcomes": best.get("outcomes"),
        "kind": best.get("kind"),
    }


class DashboardHandler(BaseHTTPRequestHandler):
    server_version = "TrenchRadarDashboard/1.0"

    def log_message(self, fmt: str, *args: Any) -> None:
        return

    def _json(self, code: int, payload: dict) -> None:
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _file(self, path: Path, content_type: str) -> None:
        if not path.is_file():
            self.send_error(404)
            return
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path in ("/", "/index.html"):
            return self._file(STATIC / "index.html", "text/html; charset=utf-8")

        if path == "/api/meta":
            port = self.server.server_address[1]  # type: ignore[attr-defined]
            ip = guess_lan_ip()
            return self._json(
                200,
                {
                    "port": port,
                    "lan_ip": ip,
                    "urls": [
                        f"http://127.0.0.1:{port}",
                        f"http://{ip}:{port}",
                    ],
                    "today": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                    "board_api": BOARD_API,
                    "enrich_outcomes": True,
                },
            )

        if path == "/api/status":
            cfg = load_radar_config()
            return self._json(200, get_self_correction_status(cfg))

        if path == "/api/today":
            day = (qs.get("day") or [None])[0]
            quick_raw = (qs.get("quick") or [""])[0] or ""
            quick = str(quick_raw).lower() in ("1", "true", "yes")
            alerts = alerts_for_day(day)
            cfg = load_radar_config()
            ranked = rank_runners(alerts, cfg, attach_outcomes=not quick)
            coin = _coin_of_day_from_runners(ranked)
            accuracy = compute_accuracy(ranked, cfg)
            correction = get_self_correction_status(cfg, ranked=ranked)
            return self._json(
                200,
                {
                    "day": day or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                    "alert_count": len(alerts),
                    "runners": ranked,
                    "coin_of_day": coin,
                    "accuracy": accuracy,
                    "self_correction": correction,
                },
            )

        if path == "/api/history":
            days: dict[str, int] = {}
            for a in load_alerts():
                d = a.get("day") or "?"
                days[d] = days.get(d, 0) + 1
            return self._json(200, {"days": days})

        if path == "/api/og-match":
            symbol = (qs.get("symbol") or [""])[0]
            search = (qs.get("search") or [""])[0] or None
            mint = (qs.get("mint") or [""])[0] or None
            if not symbol and not search:
                return self._json(400, {"error": "symbol or search required"})
            db_path = ensure_archive(load_radar_config())
            if not db_path:
                return self._json(503, {"error": "archive disabled"})
            matches = find_og_matches(
                symbol=symbol or None,
                search=search,
                exclude_mint=mint or None,
                db_path=db_path,
            )
            return self._json(200, {"matches": matches})

        if path == "/api/dex":
            mint = (qs.get("mint") or [""])[0]
            if not mint:
                return self._json(400, {"error": "mint required"})
            snap = fetch_token(mint)
            if not snap:
                return self._json(404, {"error": "no dex data"})
            return self._json(200, snap)

        self.send_error(404)


class ReuseHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True


def start_dashboard(host: str, port: int) -> ReuseHTTPServer | None:
    """Bind dashboard; replace stale listener on configured port."""
    import time

    ip = guess_lan_ip()
    meta = _board_meta(port)
    if meta and int(meta.get("board_api") or 0) >= BOARD_API:
        print(
            f"[dashboard] reusing http://127.0.0.1:{port} (board api {meta.get('board_api')})",
            flush=True,
        )
        return None
    if meta is not None:
        print(f"[dashboard] stale board on :{port} — restarting listener", flush=True)
        _kill_listeners_on_port(port)
        time.sleep(0.35)

    for attempt in range(10):
        p = port + attempt
        if attempt > 0:
            meta = _board_meta(p)
            if meta and int(meta.get("board_api") or 0) >= BOARD_API:
                print(f"[dashboard] reusing http://127.0.0.1:{p}", flush=True)
                return None
        try:
            httpd = ReuseHTTPServer((host, p), DashboardHandler)
        except OSError as e:
            if attempt == 0:
                print(
                    f"[dashboard] port {p} busy ({e}) — trying {p + 1}…",
                    flush=True,
                )
            continue
        print(
            f"[dashboard] http://127.0.0.1:{p}  (LAN: http://{ip}:{p})",
            flush=True,
        )
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        return httpd
    print(
        "[dashboard] could not bind any port — radar still runs without board",
        flush=True,
    )
    return None


if __name__ == "__main__":
    import sys
    import time

    sys.path.insert(0, str(ROOT.parent))
    start_dashboard("0.0.0.0", 8765)
    while True:
        time.sleep(3600)
