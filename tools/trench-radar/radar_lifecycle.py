"""Cooperative shutdown — menu bar OFF must stop alerts/notifications immediately."""

from __future__ import annotations

import signal
import subprocess
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ARMED_PATH = ROOT / ".radar_armed"
PID_PATH = ROOT / ".radar.pid"

_shutdown = threading.Event()
_overlay_procs: list[subprocess.Popen] = []
_overlay_lock = threading.Lock()


def set_armed(on: bool) -> None:
    ARMED_PATH.write_text("1" if on else "0", encoding="utf-8")


def is_armed() -> bool:
    if not ARMED_PATH.exists():
        return True
    return ARMED_PATH.read_text(encoding="utf-8").strip() == "1"


def should_alert() -> bool:
    return is_armed() and not _shutdown.is_set()


def register_overlay(proc: subprocess.Popen) -> None:
    with _overlay_lock:
        _overlay_procs.append(proc)


def dismiss_overlays() -> None:
    with _overlay_lock:
        procs = list(_overlay_procs)
        _overlay_procs.clear()
    for proc in procs:
        try:
            proc.terminate()
        except OSError:
            pass
    # Orphan overlay subprocesses (start_new_session) from earlier alerts
    try:
        subprocess.run(
            ["/usr/bin/pkill", "-f", str(ROOT / "overlay.py") + " --show"],
            capture_output=True,
            timeout=2,
        )
    except (OSError, subprocess.TimeoutExpired):
        pass


def write_pid() -> None:
    PID_PATH.write_text(str(__import__("os").getpid()), encoding="utf-8")


def clear_pid() -> None:
    try:
        PID_PATH.unlink()
    except OSError:
        pass


def install_signal_handlers() -> None:
    def _handle(signum: int, _frame: object) -> None:
        _shutdown.set()
        set_armed(False)
        dismiss_overlays()
        clear_pid()
        raise SystemExit(0)

    signal.signal(signal.SIGTERM, _handle)
    signal.signal(signal.SIGINT, _handle)


def bootstrap_from_menu_bar() -> None:
    """New radar.py process: honor OFF if user toggled before spawn exited."""
    install_signal_handlers()
    write_pid()
    if not is_armed():
        print("[radar] armed=0 — exit (Radar OFF)", flush=True)
        clear_pid()
        sys.exit(0)
