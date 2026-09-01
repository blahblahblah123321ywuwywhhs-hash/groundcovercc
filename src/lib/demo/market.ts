import type { ChartTimeframe } from "@/lib/demo/types";
import type { OhlcvCandle } from "@/lib/types";

const TIMEFRAME_SEC: Record<ChartTimeframe, number> = {
  "5m": 300,
  "15m": 900,
  "1h": 3600,
  "4h": 14400,
  "1D": 86400,
};

const MAX_CANDLES = 120;
/** Small per-trade impact so candles stay realistic at high bot frequency. */
const IMPACT_PCT_PER_SOL = 0.055;

export interface DemoTradeImpact {
  side: "buy" | "sell";
  amountIn: number;
  amountOut: number;
}

export function getDemoIntervalSec(timeframe: ChartTimeframe): number {
  return TIMEFRAME_SEC[timeframe];
}

/** Close finished candles and append new ones so the chart doesn't become one giant bar. */
export function advanceDemoCandles(
  candles: OhlcvCandle[],
  timeframe: ChartTimeframe,
): OhlcvCandle[] {
  if (candles.length === 0) return candles;

  const intervalSec = getDemoIntervalSec(timeframe);
  const now = Math.floor(Date.now() / 1000);
  const next = candles.map((candle) => ({ ...candle }));
  let last = next[next.length - 1];
  if (!last) return next;

  let cursor = last.time;
  while (cursor + intervalSec <= now) {
    const open = last.close;
    const drift = (Math.random() - 0.47) * 0.022;
    const close = Math.max(open * (1 + drift), 0.000001);
    const wick = open * (0.0015 + Math.random() * 0.006);

    const candle: OhlcvCandle = {
      time: cursor + intervalSec,
      open,
      close,
      high: Math.max(open, close) + wick,
      low: Math.min(open, close) - wick * 0.85,
      volume: 6_000 + Math.random() * 32_000,
    };

    next.push(candle);
    last = candle;
    cursor = candle.time;
  }

  return next.length > MAX_CANDLES ? next.slice(-MAX_CANDLES) : next;
}

export function applyDemoTradeToCandles(
  candles: OhlcvCandle[],
  side: "buy" | "sell",
  solAmount: number,
  timeframe: ChartTimeframe,
): { candles: OhlcvCandle[]; priceUsd: number } {
  let next = advanceDemoCandles(candles, timeframe);
  if (next.length === 0 || solAmount <= 0) {
    return { candles: next, priceUsd: next[next.length - 1]?.close ?? 0 };
  }

  next = next.map((candle, index) =>
    index === next.length - 1 ? { ...candle } : candle,
  );
  const last = next[next.length - 1];
  if (!last) return { candles: next, priceUsd: 0 };

  const impactPct = (side === "buy" ? 1 : -1) * solAmount * IMPACT_PCT_PER_SOL;
  const newClose = Math.max(last.close * (1 + impactPct / 100), 0.000001);

  last.close = newClose;
  last.high = Math.max(last.high, newClose);
  last.low = Math.min(last.low, newClose);
  last.volume += solAmount * 150 * 90;

  return { candles: next, priceUsd: newClose };
}

export function solNotionalFromTrade(trade: DemoTradeImpact): number {
  return trade.side === "buy" ? trade.amountIn : trade.amountOut;
}
