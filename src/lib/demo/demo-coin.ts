import type { OhlcvCandle, TokenDetail } from "@/lib/types";
import type { ChartTimeframe } from "@/lib/demo/types";

export const DEMO_MINT = "DEMO111111111111111111111111111111111111111";
export const DEMO_POOL = "DEMOPOOL11111111111111111111111111111111111";

export const DEMO_TOKEN: TokenDetail = {
  id: DEMO_MINT,
  name: "GroundCover Demo",
  symbol: "DEMO",
  address: DEMO_MINT,
  poolAddress: DEMO_POOL,
  imageUrl: undefined,
  priceUsd: 0.0042,
  priceChange24h: 18.4,
  marketCapUsd: 4_200_000,
  volume24hUsd: 890_000,
  liquidityUsd: 420_000,
  ageMinutes: 60 * 24 * 14,
  txns24h: 1840,
  dex: "GroundCover",
  fdvUsd: 4_200_000,
  pairCreatedAt: Date.now() - 14 * 86_400_000,
};

const TIMEFRAME_MINUTES: Record<ChartTimeframe, number> = {
  "5m": 5,
  "15m": 15,
  "1h": 60,
  "4h": 240,
  "1D": 1440,
};

const CANDLE_COUNTS: Record<ChartTimeframe, number> = {
  "5m": 120,
  "15m": 96,
  "1h": 72,
  "4h": 60,
  "1D": 90,
};

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16_807 + 0) % 2_147_483_647;
    return (state % 1000) / 1000;
  };
}

export function generateDemoOhlcv(
  timeframe: ChartTimeframe = "5m",
  basePrice = DEMO_TOKEN.priceUsd,
): OhlcvCandle[] {
  const intervalSec = TIMEFRAME_MINUTES[timeframe] * 60;
  const count = CANDLE_COUNTS[timeframe];
  const rand = seededRandom(intervalSec + count);
  const now = Math.floor(Date.now() / 1000);
  const start = now - count * intervalSec;

  let price = basePrice * 0.72;
  const candles: OhlcvCandle[] = [];

  for (let index = 0; index < count; index += 1) {
    const drift = (rand() - 0.46) * 0.035;
    const open = price;
    const close = Math.max(open * (1 + drift), 0.00001);
    const wick = Math.abs(drift) * open * (0.4 + rand() * 0.8);
    const high = Math.max(open, close) + wick;
    const low = Math.min(open, close) - wick * 0.6;
    const volume = 12_000 + rand() * 85_000;

    candles.push({
      time: start + index * intervalSec,
      open,
      high,
      low,
      close,
      volume,
    });

    price = close;
  }

  const last = candles[candles.length - 1];
  if (last) {
    last.close = basePrice;
    last.high = Math.max(last.high, basePrice);
    last.low = Math.min(last.low, basePrice);
  }

  return candles;
}

export function getDemoPriceAtTime(timeframe: ChartTimeframe): number {
  const candles = generateDemoOhlcv(timeframe);
  return candles[candles.length - 1]?.close ?? DEMO_TOKEN.priceUsd;
}
