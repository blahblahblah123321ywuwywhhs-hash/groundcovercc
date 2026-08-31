# GroundCover Phantom Bridge (browser extension)

This lives **outside** the GroundCover web app. Install it in Chrome to connect your **Phantom browser extension** for real swaps without embedding wallet code in the Next.js app.

## What it does

- Injects `window.groundcoverPhantom` on allowed GroundCover domains
- Connects to the Phantom extension (`window.phantom.solana`)
- Opens swaps in **Phantom + Jupiter** (external — not in-app signing)
- Calls GroundCover's deeplink API for swap URLs

## Install (free, local)

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder: `extensions/groundcover-phantom-bridge`
5. Install [Phantom](https://phantom.app/) if you haven't already

## Allowed sites

- `https://groundcover-five.vercel.app`
- `http://localhost:3000`

Add more origins in `manifest.json` if you deploy elsewhere.

## API (from browser console on GroundCover)

```javascript
// Check Phantom is available
window.groundcoverPhantom?.isAvailable()

// Connect wallet
await window.groundcoverPhantom.connect()

// Read SOL balance (read-only RPC)
await window.groundcoverPhantom.getBalance()

// Open a real swap externally (Phantom + Jupiter)
window.groundcoverPhantom.openSwap("TOKEN_MINT_ADDRESS", "buy")

// Or fetch deeplinks from GroundCover server
await window.groundcoverPhantom.fetchSwapDeeplink("TOKEN_MINT_ADDRESS", "buy")
```

## GroundCover server API

```
GET /api/wallet/swap-deeplink?mint=<TOKEN_MINT>&side=buy|sell
```

Returns Jupiter + Phantom universal links. No wallet keys touch the server.

## Practice mode vs real trades

- `/demo` = fake SOL + DEMO in localStorage. **No Phantom, no real money.**
- Real token pages = use this extension + external Jupiter for actual swaps.

## Security notes

- Private keys stay in Phantom — never in GroundCover or this extension
- This extension only runs on domains listed in `manifest.json`
- Review `page-bridge.js` before loading unpacked in Chrome
