# Trench Radar — macOS menu bar app

Toggle **Radar ON/OFF** from the menu bar. No Terminal each session.

## One-time: Xcode project

1. Open **Xcode** → **File → New → Project**
2. **macOS → App** → Next  
   - Product Name: **TrenchRadar**  
   - Interface: **SwiftUI**  
   - Language: **Swift**  
   - Uncheck tests if you want  
3. Save inside:  
   `~/Projects/memecoin-terminal/tools/trench-radar/macos/TrenchRadarXcode/`  
   (any folder is fine)
4. Delete Xcode’s default `ContentView.swift` and `TrenchRadarApp.swift` if it created duplicates.
5. **File → Add Files to “TrenchRadar”…** → select folder:  
   `tools/trench-radar/macos/TrenchRadar/`  
   (add `TrenchRadarApp.swift` + `RadarRunner.swift`)
6. Target → **General** → **Minimum Deployments**: macOS **13.0** (Menu Bar Extra).
7. Target → **Signing & Capabilities** → your **Team** (Personal Team is OK).
8. **Turn off App Sandbox** (required): Signing & Capabilities → **App Sandbox** → **−** to remove it.  
   Or set **Code Signing Entitlements** to `TrenchRadar/TrenchRadar.entitlements` (sandbox disabled).  
   Without this, the app cannot run `~/Projects/.../.venv/bin/python3`.
9. Target → **Info** → add **Application is agent (UIElement)** = **YES** (`LSUIElement`).  
   Hides the Dock icon; control is only from the **menu bar** power icon.
10. Replace Xcode’s `TrenchRadarApp.swift` with the latest from `macos/TrenchRadar/` (uses **NSStatusItem**, not only SwiftUI `MenuBarExtra`).
11. **Product → Run** (⌘R). Look for a **power** icon at the **top-right** of the screen (left of Wi‑Fi).  
    **Left-click** = panel. **Right-click** = open logs.  
    On a MacBook with a notch, check the **»** overflow if needed.

## Menu does not open / Radar dies instantly

| Symptom | Fix |
|--------|-----|
| No icon in menu bar at all | Confirm **only one** `@main` in the target (delete Xcode’s default `*App.swift` duplicate). Re-copy `TrenchRadarApp.swift` from this repo. Set **LSUIElement** = YES. Clean build (⇧⌘K) and run again. |
| Dock icon but no menu icon | Old build still using `WindowGroup` only — swap in repo `TrenchRadarApp.swift` (NSStatusItem). |
| Click menu bar icon, no panel | **Left-click** the power icon. **⌘Q** quit stale copies (Activity Monitor → TrenchRadar). |
| Toggle ON then immediately OFF | Open **Open logs** from menu → read `radar.log`. Often: missing `config.yaml`, bad venv, or **App Sandbox still on**. |
| Python runs but no red flash | Grant **Accessibility** / **Screen Recording** if macOS prompts when `overlay.py` runs. |

## Python backend (same as before)

The app runs:

`~/Projects/memecoin-terminal/tools/trench-radar/.venv/bin/python3 radar.py`

Before first toggle ON:

```bash
cd ~/Projects/memecoin-terminal/tools/trench-radar
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp config.example.yaml config.yaml   # if needed
# .env with J7_JWT
```

Add **`dexscreener`** block to `config.yaml` (see `config.example.yaml`).

## Custom install path

If the repo isn’t under `~/Projects/memecoin-terminal/...`, either move the repo or edit **`RadarRunner.swift`** `radarHome` default, or set once in Terminal:

```bash
defaults write com.your.bundle.id trenchRadarHome -string "/full/path/to/tools/trench-radar"
```

(Use your app’s bundle id from Xcode **General** after you know it.)

## Dexscreener behavior

| Alert | Opens |
|-------|--------|
| Pulse spike | Axiom (if enabled) + Dex **new pairs** and/or **`/solana/{mint}`** when mint is in the PumpDev message |
| J7 keyword | Dex **search?q=keyword** (+ Axiom if enabled) |

No Dex API key required — browser tabs only.

## Ship to Applications

**Product → Archive → Distribute App → Copy App** → drag **Trench Radar.app** to `/Applications`.

Keep `config.yaml` and `.env` in the `trench-radar` folder (not inside the .app).
