"""Fullscreen red alert overlay (macOS). Tk must run on the process main thread."""

from __future__ import annotations

import json
import subprocess
import sys
import tkinter as tk
from pathlib import Path
from typing import Callable

from browser_open import open_url as open_in_browser
from radar_lifecycle import register_overlay

ROOT = Path(__file__).resolve().parent


class RedAlertOverlay:
    def __init__(self, alpha: float = 0.45, auto_dismiss_seconds: int = 8) -> None:
        self.alpha = max(0.15, min(0.85, alpha))
        self.auto_dismiss_seconds = auto_dismiss_seconds

    def show(
        self,
        title: str,
        message: str,
        on_dismiss: Callable[[], None] | None = None,
        *,
        open_url: str | None = None,
        browser_app: str | None = None,
    ) -> None:
        if on_dismiss is not None:
            pass
        payload = json.dumps(
            {
                "title": title,
                "message": message,
                "alpha": self.alpha,
                "auto_dismiss_seconds": self.auto_dismiss_seconds,
                "open_url": open_url,
                "browser_app": browser_app,
            }
        )
        from radar_lifecycle import should_alert

        if not should_alert():
            return
        try:
            proc = subprocess.Popen(
                [sys.executable, str(ROOT / "overlay.py"), "--show"],
                stdin=subprocess.PIPE,
                cwd=str(ROOT),
                start_new_session=True,
            )
            register_overlay(proc)
            assert proc.stdin is not None
            proc.stdin.write(payload.encode("utf-8"))
            proc.stdin.close()
        except OSError as e:
            print(f"[overlay] spawn failed: {e}", file=sys.stderr)

    def run_blocking(
        self,
        title: str,
        message: str,
        *,
        open_url: str | None = None,
        browser_app: str | None = None,
    ) -> None:
        self._run_ui(title, message, open_url=open_url, browser_app=browser_app)

    def _open_in_browser(self, url: str, browser_app: str | None) -> None:
        open_in_browser(url, browser_app)

    def _run_ui(
        self,
        title: str,
        message: str,
        *,
        open_url: str | None = None,
        browser_app: str | None = None,
    ) -> None:
        root = tk.Tk()
        root.title("Trench Radar")
        root.configure(bg="#cc0000")
        root.attributes("-fullscreen", True)
        root.attributes("-topmost", True)
        try:
            root.attributes("-alpha", self.alpha)
        except tk.TclError:
            pass

        hint = "Click to open coin in browser · NFA" if open_url else "Click anywhere to dismiss · NFA"
        self._build_labels(root, title, message, hint=hint)

        def dismiss(_event=None) -> None:
            if open_url:
                self._open_in_browser(open_url, browser_app)
            root.destroy()

        root.bind("<Button-1>", dismiss)
        root.bind("<Escape>", dismiss)
        root.bind("<Key>", dismiss)

        if self.auto_dismiss_seconds > 0:
            root.after(self.auto_dismiss_seconds * 1000, dismiss)

        root.lift()
        root.focus_force()
        root.mainloop()

    def _build_labels(self, root: tk.Tk, title: str, message: str, *, hint: str) -> None:
        tk.Label(
            root,
            text=title,
            font=("Helvetica", 28, "bold"),
            fg="white",
            bg="#cc0000",
        ).pack(expand=True)
        tk.Label(
            root,
            text=message,
            font=("Helvetica", 16),
            fg="#ffe0e0",
            bg="#cc0000",
            wraplength=900,
            justify="center",
        ).pack(pady=20)
        tk.Label(
            root,
            text=hint,
            font=("Helvetica", 12),
            fg="#ffcccc",
            bg="#cc0000",
        ).pack(side=tk.BOTTOM, pady=40)


def _log_overlay_error(exc: BaseException) -> None:
    log = ROOT / "overlay.log"
    import traceback

    with log.open("a", encoding="utf-8") as f:
        f.write(traceback.format_exc())
        f.write("\n")


def _cli_show() -> None:
    try:
        data = json.load(sys.stdin)
        ov = RedAlertOverlay(
            alpha=float(data.get("alpha", 0.45)),
            auto_dismiss_seconds=int(data.get("auto_dismiss_seconds", 8)),
        )
        ov.run_blocking(
            data["title"],
            data["message"],
            open_url=data.get("open_url"),
            browser_app=data.get("browser_app"),
        )
    except BaseException as e:
        _log_overlay_error(e)
        raise SystemExit(1) from e


if __name__ == "__main__":
    if len(sys.argv) >= 2 and sys.argv[1] == "--show":
        _cli_show()
    else:
        print("Usage: overlay.py --show  (JSON on stdin)", file=sys.stderr)
        sys.exit(1)
