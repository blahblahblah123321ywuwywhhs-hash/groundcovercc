import type { OhlcvCandle, TokenDetail } from "@/lib/types";

export interface TokenAboutStats {
  subtitle?: string;
  changes: { label: string; value: number }[];
  buys: number;
  sells: number;
  buyVolumeUsd: number;
  sellVolumeUsd: number;
  buyers: number;
  sellers: number;
}

function changeFromCandles(candles: OhlcvCandle[]): number {
  if (candles.length < 2) return 0;
  const first = candles[0].open;
  const last = candles[candles.length - 1].close;
  if (first <= 0) return 0;
  return ((last - first) / first) * 100;
}

function sliceCandles(candles: OhlcvCandle[], count: number): OhlcvCandle[] {
  return candles.slice(Math.max(candles.length - count, 0));
}

export function buildAboutStatsFromToken(
  token: TokenDetail,
  candles: OhlcvCandle[] = [],
): TokenAboutStats {
  const buys = Math.max(Math.round(token.txns24h * 0.52), 0);
  const sells = Math.max(token.txns24h - buys, 0);
  const totalVolume = token.volume24hUsd;
  const buyShare = buys + sells > 0 ? buys / (buys + sells) : 0.5;

  return {
    subtitle: token.website ? `Verified on ${token.dex}` : undefined,
    changes: [
      { label: "5M", value: changeFromCandles(sliceCandles(candles, 1)) },
      { label: "1H", value: changeFromCandles(sliceCandles(candles, 12)) },
      { label: "4H", value: changeFromCandles(sliceCandles(candles, 48)) },
      { label: "1D", value: token.priceChange24h },
    ],
    buys,
    sells,
    buyVolumeUsd: totalVolume * buyShare,
    sellVolumeUsd: totalVolume * (1 - buyShare),
    buyers: Math.max(Math.round(buys * 0.45), 0),
    sellers: Math.max(Math.round(sells * 0.45), 0),
  };
}

export function buildDemoAboutStats(priceChange24h: number): TokenAboutStats {
  return {
    subtitle: "Practice coin — stats simulate live market flow",
    changes: [
      { label: "5M", value: -1.26 },
      { label: "1H", value: -8.75 },
      { label: "4H", value: -5.45 },
      { label: "1D", value: priceChange24h },
    ],
    buys: 1667,
    sells: 1375,
    buyVolumeUsd: 190_600,
    sellVolumeUsd: 201_500,
    buyers: 753,
    sellers: 760,
  };
}
