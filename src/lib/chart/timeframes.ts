import type { ChartTimeframe } from "@/lib/demo/types";

export interface ChartTimeframeConfig {
  label: ChartTimeframe;
  geckoUnit: "minute" | "hour" | "day";
  aggregate: number;
  limit: number;
  intervalSec: number;
  demoCandleCount: number;
}

export const CHART_TIMEFRAMES: ChartTimeframeConfig[] = [
  { label: "1s", geckoUnit: "minute", aggregate: 1, limit: 300, intervalSec: 1, demoCandleCount: 300 },
  { label: "1m", geckoUnit: "minute", aggregate: 1, limit: 120, intervalSec: 60, demoCandleCount: 120 },
  { label: "5m", geckoUnit: "minute", aggregate: 5, limit: 120, intervalSec: 300, demoCandleCount: 120 },
  { label: "15m", geckoUnit: "minute", aggregate: 15, limit: 96, intervalSec: 900, demoCandleCount: 96 },
  { label: "1h", geckoUnit: "hour", aggregate: 1, limit: 72, intervalSec: 3600, demoCandleCount: 72 },
  { label: "4h", geckoUnit: "hour", aggregate: 4, limit: 60, intervalSec: 14400, demoCandleCount: 60 },
  { label: "1D", geckoUnit: "day", aggregate: 1, limit: 90, intervalSec: 86400, demoCandleCount: 90 },
];

export const CHART_TIMEFRAME_LABELS = CHART_TIMEFRAMES.map((item) => item.label);

export function getTimeframeConfig(timeframe: ChartTimeframe): ChartTimeframeConfig {
  return CHART_TIMEFRAMES.find((item) => item.label === timeframe) ?? CHART_TIMEFRAMES[2]!;
}

export function getDemoIntervalSec(timeframe: ChartTimeframe): number {
  return getTimeframeConfig(timeframe).intervalSec;
}

export function getDemoCandleCount(timeframe: ChartTimeframe): number {
  return getTimeframeConfig(timeframe).demoCandleCount;
}

export function isDemoOnlyTimeframe(timeframe: ChartTimeframe): boolean {
  return timeframe === "1s";
}
