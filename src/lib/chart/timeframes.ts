import type { ChartTimeframe } from "@/lib/demo/types";

export interface ChartTimeframeConfig {
  label: ChartTimeframe;
  geckoUnit: "minute" | "hour" | "day";
  aggregate: number;
  limit: number;
}

export const CHART_TIMEFRAMES: ChartTimeframeConfig[] = [
  { label: "5m", geckoUnit: "minute", aggregate: 5, limit: 120 },
  { label: "15m", geckoUnit: "minute", aggregate: 15, limit: 96 },
  { label: "1h", geckoUnit: "hour", aggregate: 1, limit: 72 },
  { label: "4h", geckoUnit: "hour", aggregate: 4, limit: 60 },
  { label: "1D", geckoUnit: "day", aggregate: 1, limit: 90 },
];

export function getTimeframeConfig(
  timeframe: ChartTimeframe,
): ChartTimeframeConfig {
  return (
    CHART_TIMEFRAMES.find((item) => item.label === timeframe) ?? CHART_TIMEFRAMES[0]
  );
}
