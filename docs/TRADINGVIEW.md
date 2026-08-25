# TradingView Advanced Charts

GroundCover uses **TradingView Advanced Charts** (the full terminal widget Axiom/Fomo-style), not Lightweight Charts alone.

## 1. Get the library

1. Apply for access: https://www.tradingview.com/advanced-charts/
2. Download the **Charting Library** bundle from TradingView after approval
3. Install it into this repo:

```bash
npm run setup:tradingview -- /path/to/charting_library
```

This copies files to `public/charting_library/`.

## 2. Verify

Restart the dev server and open `/demo`. If the library is present, the chart loads with the native TradingView toolbar (interval, indicators, undo/redo, etc.).

If the library is missing, the demo falls back to the built-in Lightweight Charts view.

## 3. Datafeed

OHLCV is served through GroundCover UDF routes:

- `GET /api/tv/config`
- `GET /api/tv/symbols?symbol=`
- `GET /api/tv/history?symbol=&resolution=&from=&to=`

Demo symbol: `GROUNDCOVER:DEMO`  
Live pools: `SOLANA:<poolAddress>`

## 4. Production

- Add `public/charting_library/` to your deploy artifact (or run the setup script in CI with licensed files from secrets)
- Ensure your TradingView license covers your production domain
- Optional: set chart storage keys if you enable saved layouts via TradingView cloud
