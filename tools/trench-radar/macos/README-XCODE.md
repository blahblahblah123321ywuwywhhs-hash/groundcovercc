# Trench Radar — macOS menu bar app

Toggle **Radar ON/OFF** from the menu bar. No Terminal each session.

## Open the real project (do this)

**Git push does not fix Xcode.** Your old hand-made project may be wrong. Use the project **in this repo**:

1. In **Finder**, go to:  
   `~/Projects/memecoin-terminal/tools/trench-radar/macos/`
2. Double-click **`TrenchRadar.xcodeproj`** (blue Xcode icon).
3. Xcode opens → top-left click **▶ Run** (or ⌘R).
4. Look at the **top-right of the screen** (left of Wi‑Fi) for a **power** icon.  
   **Left-click** = menu. **Right-click** = logs.

No `.venv`, no Python files, nothing in “Copy Bundle Resources” — only 2 code files.

## One-time: Signing

1. Click the blue **Trench Radar** project icon (left sidebar, top).
2. Under **TARGETS**, pick **Trench Radar**.
3. **Signing & Capabilities** → **Team** → your Apple ID (Personal Team).

Sandbox is already **off** in this project.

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

## Custom install path

If the repo isn’t under `~/Projects/memecoin-terminal/...`, edit **`RadarRunner.swift`** `radarHome` default, or:

```bash
defaults write com.memecointerminal.TrenchRadar trenchRadarHome -string "/full/path/to/tools/trench-radar"
```

## Still no icon?

1. **Activity Monitor** → search **Trench Radar** → quit all copies.
2. Only open **`TrenchRadar.xcodeproj`** from the path above (not an old project elsewhere).
3. **Product → Clean Build Folder** (⇧⌘K) → **Run** again.
4. MacBook with notch: click **»** at the right of the menu bar — icon may be in the overflow.

## Ship to Applications

**Product → Archive → Distribute App → Copy App** → drag **Trench Radar.app** to `/Applications`.

Keep `config.yaml` and `.env` in the `trench-radar` folder (not inside the .app).
