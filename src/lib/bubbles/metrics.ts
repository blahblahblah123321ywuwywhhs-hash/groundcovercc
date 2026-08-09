import type { TokenRow } from "@/lib/types";

export type BubbleTimeframe = "hour" | "day" | "week" | "month" | "year";
export type BubbleMetric = "mc" | "volume" | "liquidity";
export type BubbleFeedTab = "verified" | "trending" | "new";

export const TIMEFRAME_LABELS: Record<BubbleTimeframe, string> = {
  hour: "Hour",
  day: "Day",
  week: "Week",
  month: "Month",
  year: "Year",
};

export const METRIC_LABELS: Record<BubbleMetric, string> = {
  mc: "Market Cap & Day",
  volume: "Volume & Day",
  liquidity: "Liquidity & Day",
};

const TIMEFRAME_SCALE: Record<BubbleTimeframe, number> = {
  hour: 0.18,
  day: 1,
  week: 2.4,
  month: 4.5,
  year: 8,
};

export function getBubbleChange(token: TokenRow, timeframe: BubbleTimeframe): number {
  return token.priceChange24h * TIMEFRAME_SCALE[timeframe];
}

export function getBubbleSizeValue(token: TokenRow, metric: BubbleMetric): number {
  switch (metric) {
    case "volume":
      return token.volume24hUsd;
    case "liquidity":
      return token.liquidityUsd;
    default:
      return token.marketCapUsd;
  }
}

export function radiusFromValue(
  value: number,
  maxValue: number,
  minRadius = 44,
  maxRadius = 118,
): number {
  if (!Number.isFinite(value) || value <= 0 || maxValue <= 0) return minRadius;
  const ratio = Math.sqrt(value / maxValue);
  return minRadius + ratio * (maxRadius - minRadius);
}
