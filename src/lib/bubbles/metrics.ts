import type { TokenRow } from "@/lib/types";

export type BubbleTimeframe = "hour" | "day" | "week" | "month" | "year";
export type BubbleMetric = "mc" | "volume" | "liquidity";
export type BubbleFeedTab = "verified" | "trending" | "new";

export const BUBBLE_METRICS: BubbleMetric[] = ["mc", "volume", "liquidity"];

export const TIMEFRAME_LABELS: Record<BubbleTimeframe, string> = {
  hour: "Hour",
  day: "Day",
  week: "Week",
  month: "Month",
  year: "Year",
};

export const METRIC_LABELS: Record<BubbleMetric, string> = {
  mc: "Market cap",
  volume: "Volume",
  liquidity: "Liquidity",
};

export const BUBBLE_SIZE_LABELS: Record<BubbleMetric, string> = METRIC_LABELS;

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

export function radiusFromRange(
  value: number,
  minValue: number,
  maxValue: number,
  minRadius = 36,
  maxRadius = 120,
): number {
  if (!Number.isFinite(value) || value <= 0) return minRadius;
  if (maxValue <= minValue) return maxRadius;

  const ratio = Math.max(0, Math.min(1, (value - minValue) / (maxValue - minValue)));
  const eased = Math.pow(ratio, 0.5);
  return minRadius + eased * (maxRadius - minRadius);
}

/** @deprecated Use radiusFromRange with min/max for clearer size spread. */
export function radiusFromValue(
  value: number,
  maxValue: number,
  minRadius = 36,
  maxRadius = 120,
): number {
  return radiusFromRange(value, 0, maxValue, minRadius, maxRadius);
}
