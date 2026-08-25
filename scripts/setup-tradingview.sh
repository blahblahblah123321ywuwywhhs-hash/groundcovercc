#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="$ROOT/public/charting_library"
SOURCE="${1:-}"

if [[ -z "$SOURCE" ]]; then
  cat <<'EOF'
Usage: npm run setup:tradingview -- /path/to/charting_library

1. Request access: https://www.tradingview.com/advanced-charts/
2. Download the Charting Library bundle from TradingView
3. Run this script pointing at the extracted folder

Example:
  npm run setup:tradingview -- ~/Downloads/charting_library
EOF
  exit 1
fi

if [[ ! -f "$SOURCE/charting_library.standalone.js" ]]; then
  echo "Could not find charting_library.standalone.js in: $SOURCE"
  exit 1
fi

rm -rf "$TARGET"
mkdir -p "$ROOT/public"
cp -R "$SOURCE" "$TARGET"

echo "Installed TradingView Charting Library to public/charting_library/"
echo "Restart the dev server, then reload /demo."
