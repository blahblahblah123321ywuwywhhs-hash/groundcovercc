"""Open alert URLs in a specific browser (works when another browser is frontmost)."""

from __future__ import annotations

import subprocess
import sys
import time
from typing import Sequence

CHROME_APP = "Google Chrome"
BRAVE_APP = "Brave Browser"


def _escape_applescript(s: str) -> str:
    return s.replace("\\", "\\\\").replace('"', '\\"')


def _run_osascript(script: str) -> bool:
    r = subprocess.run(
        ["/usr/bin/osascript", "-e", script],
        capture_output=True,
        text=True,
    )
    if r.returncode != 0:
        err = (r.stderr or r.stdout or "").strip()
        if err:
            print(f"[browser] AppleScript: {err}", file=sys.stderr)
        return False
    return True


def _chromium_tabs_script(app_name: str, urls: Sequence[str]) -> str:
    """Axiom first in active tab, Dex in a new tab; focus Axiom."""
    ordered = [u for u in urls if u][:2]
    if not ordered:
        return ""
    app_e = _escape_applescript(app_name)
    lines = [
        f'tell application "{app_e}"',
        "    activate",
        "    if (count of windows) = 0 then",
        "        make new window",
        "    end if",
        "    tell front window",
    ]
    u0 = _escape_applescript(ordered[0])
    lines.append(f'        set URL of active tab to "{u0}"')
    for url in ordered[1:]:
        u = _escape_applescript(url)
        lines.append(f'        make new tab at end of tabs with properties {{URL:"{u}"}}')
    if len(ordered) >= 2:
        lines.append("        set active tab index to ((count of tabs) - 1)")
    lines.extend(["    end tell", "end tell"])
    return "\n".join(lines)


def open_urls(urls: Sequence[str], browser_app: str | None) -> None:
    """Open up to 2 URLs in order (Axiom, then Dex). Never use system default browser."""
    ordered = [u for u in urls if u][:2]
    if not ordered:
        return

    app = browser_app or CHROME_APP
    if app.lower() in ("chrome", "google chrome", "default", "system"):
        app = CHROME_APP

    if app in (CHROME_APP, BRAVE_APP):
        script = _chromium_tabs_script(app, ordered)
        if script and _run_osascript(script):
            return

    if app:
        _run_osascript(f'tell application "{_escape_applescript(app)}" to activate')
        time.sleep(0.15)

    for i, url in enumerate(ordered):
        subprocess.run(
            ["/usr/bin/open", "-a", app, url],
            capture_output=True,
            text=True,
        )
        if i + 1 < len(ordered):
            time.sleep(0.35)


def open_url(url: str, browser_app: str | None = None) -> None:
    open_urls([url], browser_app)
