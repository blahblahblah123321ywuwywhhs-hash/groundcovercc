# Trench Radar — macOS menu bar app

Click the menu bar icon → **Live alerts** checkbox (persists across launches). Silent logging runs when unchecked. No Terminal each session.

## Open the real project (do this)

**Git push does not fix Xcode.** Your old hand-made project may be wrong. Use the project **in this repo**:

1. In **Finder**, go to:  
   `~/Projects/memecoin-terminal/tools/trench-radar/macos/`
2. Double-click **`TrenchRadar.xcodeproj`** (blue Xcode icon).
3. Xcode opens → top-left click **▶ Run** (or ⌘R).
4. You should get **both**:
   - **Dock:** an icon named **Trench Radar** — **click it** to open the menu if the top bar is confusing.
   - **Menu bar (top-right):** waveform / radio icon (no text — stays visible when the bar is crowded). **Click** = menu with **Live alerts** toggle.

**Check the Xcode window title** — it must say **TrenchRadar**, not **radar** (Desktop project).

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

## Menu bar vs Dock

The **Radar ON** panel is the real UI. You can open it either way:

- **Dock:** click **Trench Radar** (what you have now — totally fine).
- **Top menu bar:** look for **TR** or a power icon **left of Wi‑Fi**. If the bar is full, click **»** (chevron) on the right — **TR** is often inside that overflow.

Turn **Radar ON** in the panel when you’re ready to listen. Use **Open logs** if something fails.

**Red flash missing but sound/links work?** After updating, toggle Radar OFF/ON. If still no red: **System Settings → Privacy & Security → Accessibility** → allow **Python** (or **Terminal**) if macOS lists them.

## Still no **TR** in the menu bar?

1. **Activity Monitor** → search **Trench Radar** → quit all copies.
2. Only open **`TrenchRadar.xcodeproj`** from the path above (not an old project elsewhere).
3. **Product → Clean Build Folder** (⇧⌘K) → **Run** again.
4. MacBook with notch: click **»** at the right of the menu bar — **TR** may be in the overflow.

## Ship to Applications

**Product → Archive → Distribute App → Copy App** → drag **Trench Radar.app** to `/Applications`.

Keep `config.yaml` and `.env` in the `trench-radar` folder (not inside the .app).
