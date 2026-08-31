import type { OhlcvCandle } from "@/lib/types";

/** Rough price impact: ~0.08% per practice SOL traded. */
const IMPACT_BPS_PER_SOL = 8;

export interface DemoTradeImpact {
  side: "buy" | "sell";
  amountIn: number;
  amountOut: number;
}

export function applyDemoTradeToCandles(
  candles: OhlcvCandle[],
  side: "buy" | "sell",
  solAmount: number,
): { candles: OhlcvCandle[]; priceUsd: number } {
  if (candles.length === 0 || solAmount <= 0) {
    return { candles, priceUsd: candles[candles.length - 1]?.close ?? 0 };
  }

  const next = candles.map((candle, index) =>
    index === candles.length - 1 ? { ...candle } : candle,
  );
  const last = next[next.length - 1];
  if (!last) return { candles: next, priceUsd: 0 };

  const impactPct = ((side === "buy" ? 1 : -1) * solAmount * IMPACT_BPS_PER_SOL) / 100;
  const newClose = Math.max(last.close * (1 + impactPct / 100), 0.000001);

  last.close = newClose;
  last.high = Math.max(last.high, newClose);
  last.low = Math.min(last.low, newClose);
  last.volume += solAmount * 150 * 750;

  return { candles: next, priceUsd: newClose };
}

export function solNotionalFromTrade(trade: DemoTradeImpact): number {
  return trade.side === "buy" ? trade.amountIn : trade.amountOut;
}
