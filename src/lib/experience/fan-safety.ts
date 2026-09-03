import { isRedDay } from "@/lib/experience/fan-copy";
import type { MarketMode } from "@/lib/experience/market-modes";
import type { TrustLevel } from "@/lib/launch/trust";

/** Fan guardrail limits — strict by default, slightly relaxed in chart mode. */
export const FAN_HOARD_MAX_BUY_FIRST_SOL = 0.25;
export const FAN_HOARD_MAX_BUY_SOL = 0.5;
export const FAN_CHART_MAX_BUY_SOL = 1;
export const FAN_DAILY_MAX_BUY_SOL = 1.5;
export const FAN_HOARD_MAX_PRICE_IMPACT_PCT = 1.5;
export const FAN_CHART_MAX_PRICE_IMPACT_PCT = 3;
export const FAN_MIN_LIQUIDITY_USD = 8_000;
export const FAN_HOARD_SLIPPAGE_BPS = 50;
export const FAN_CHART_SLIPPAGE_BPS = 100;
export const FAN_HOARD_SELL_PERCENTAGES = [25, 50] as const;
export const FAN_CHART_SELL_PERCENTAGES = [25, 50, 100] as const;

const DAILY_SPEND_KEY = "groundcover-fan-daily-spend-v1";

interface DailySpendRecord {
  date: string;
  sol: number;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readDailySpend(): DailySpendRecord {
  if (typeof window === "undefined") {
    return { date: todayKey(), sol: 0 };
  }
  try {
    const raw = window.localStorage.getItem(DAILY_SPEND_KEY);
    if (!raw) return { date: todayKey(), sol: 0 };
    const parsed = JSON.parse(raw) as DailySpendRecord;
    if (parsed.date !== todayKey()) return { date: todayKey(), sol: 0 };
    return parsed;
  } catch {
    return { date: todayKey(), sol: 0 };
  }
}

export function getFanDailySpendSol(): number {
  return readDailySpend().sol;
}

export function recordFanBuySpend(solAmount: number): void {
  if (typeof window === "undefined" || !Number.isFinite(solAmount) || solAmount <= 0) return;
  const current = readDailySpend();
  const next: DailySpendRecord = {
    date: todayKey(),
    sol: current.sol + solAmount,
  };
  window.localStorage.setItem(DAILY_SPEND_KEY, JSON.stringify(next));
}

export interface FanSwapGuardrailInput {
  side: "buy" | "sell";
  amountSol: number;
  sellPercentOfBalance?: number;
  priceImpactPct?: number | null;
  liquidityUsd?: number;
  trustLevel?: TrustLevel;
  priceChange24h?: number;
  marketMode: MarketMode;
  isFirstBuy: boolean;
}

export interface FanGuardrailResult {
  canProceed: boolean;
  blockedReason: string | null;
  warnings: string[];
  needsSellConfirm: boolean;
  forcedSlippageBps: number;
  maxBuySol: number;
}

export function maxFanBuySol(marketMode: MarketMode, isFirstBuy: boolean): number {
  if (marketMode === "chart") return FAN_CHART_MAX_BUY_SOL;
  return isFirstBuy ? FAN_HOARD_MAX_BUY_FIRST_SOL : FAN_HOARD_MAX_BUY_SOL;
}

export function maxFanPriceImpactPct(marketMode: MarketMode): number {
  return marketMode === "chart"
    ? FAN_CHART_MAX_PRICE_IMPACT_PCT
    : FAN_HOARD_MAX_PRICE_IMPACT_PCT;
}

export function fanSlippageBps(marketMode: MarketMode): number {
  return marketMode === "chart" ? FAN_CHART_SLIPPAGE_BPS : FAN_HOARD_SLIPPAGE_BPS;
}

export function evaluateFanSwapGuardrails(input: FanSwapGuardrailInput): FanGuardrailResult {
  const warnings: string[] = [];
  const forcedSlippageBps = fanSlippageBps(input.marketMode);
  const maxBuySol = maxFanBuySol(input.marketMode, input.isFirstBuy);
  const maxImpact = maxFanPriceImpactPct(input.marketMode);
  const dailySpend = getFanDailySpendSol();

  if (input.side === "buy") {
    if (input.trustLevel === "unverified") {
      return block(
        "This coin isn't verified yet. Fans can only stack verified artist launches.",
        warnings,
        forcedSlippageBps,
        maxBuySol,
      );
    }

    if (input.marketMode === "hoard" && input.trustLevel === "caution") {
      return block(
        "Safeguards are still being finalized. Wait for verified status or try practice mode first.",
        warnings,
        forcedSlippageBps,
        maxBuySol,
      );
    }

    if (input.trustLevel === "caution") {
      warnings.push(
        "Some safeguards are still pending on this launch — only stack merch-sized amounts.",
      );
    }

    if (input.amountSol > maxBuySol) {
      return block(
        `Fan cap: max ${maxBuySol} SOL per stack in ${input.marketMode === "hoard" ? "stack" : "chart"} market.`,
        warnings,
        forcedSlippageBps,
        maxBuySol,
      );
    }

    if (dailySpend + input.amountSol > FAN_DAILY_MAX_BUY_SOL) {
      const remaining = Math.max(FAN_DAILY_MAX_BUY_SOL - dailySpend, 0);
      return block(
        remaining <= 0
          ? "Daily fan buy limit reached (1.5 SOL). Come back tomorrow — stacking isn't a race."
          : `Daily fan buy limit: ${remaining.toFixed(2)} SOL left today.`,
        warnings,
        forcedSlippageBps,
        maxBuySol,
      );
    }

    if (
      input.liquidityUsd != null &&
      input.liquidityUsd > 0 &&
      input.liquidityUsd < FAN_MIN_LIQUIDITY_USD
    ) {
      return block(
        "Pool liquidity is too thin right now — wait for more depth so degens can't move the price on you.",
        warnings,
        forcedSlippageBps,
        maxBuySol,
      );
    }

    if (
      input.priceImpactPct != null &&
      input.priceImpactPct > maxImpact
    ) {
      return block(
        `Price impact too high (${input.priceImpactPct.toFixed(1)}%). Lower your amount — someone may be moving the market.`,
        warnings,
        forcedSlippageBps,
        maxBuySol,
      );
    }

    if (input.priceImpactPct != null && input.priceImpactPct > maxImpact * 0.6) {
      warnings.push("Price impact is getting high — consider a smaller stack.");
    }

    return allow(warnings, false, forcedSlippageBps, maxBuySol);
  }

  // Sell side
  if (input.marketMode === "hoard" && isRedDay(input.priceChange24h ?? 0)) {
    return block(
      "Cooling-off day — stack market blocks panic sells. Check artist updates or try chart market if you really need out.",
      warnings,
      forcedSlippageBps,
      maxBuySol,
    );
  }

  const needsSellConfirm =
    input.marketMode === "chart" ||
    (input.sellPercentOfBalance ?? 0) >= 50 ||
    isRedDay(input.priceChange24h ?? 0);

  if (
    input.priceImpactPct != null &&
    input.priceImpactPct > maxImpact
  ) {
    return block(
      `Sell impact too high (${input.priceImpactPct.toFixed(1)}%). Try a smaller amount — the pool is thin.`,
      warnings,
      forcedSlippageBps,
      maxBuySol,
    );
  }

  if (isRedDay(input.priceChange24h ?? 0)) {
    warnings.push("Red day — most fans hold through these. Only cash out if you really need to.");
  }

  return allow(warnings, needsSellConfirm, forcedSlippageBps, maxBuySol);
}

function block(
  reason: string,
  warnings: string[],
  forcedSlippageBps: number,
  maxBuySol: number,
): FanGuardrailResult {
  return {
    canProceed: false,
    blockedReason: reason,
    warnings,
    needsSellConfirm: false,
    forcedSlippageBps,
    maxBuySol,
  };
}

function allow(
  warnings: string[],
  needsSellConfirm: boolean,
  forcedSlippageBps: number,
  maxBuySol: number,
): FanGuardrailResult {
  return {
    canProceed: true,
    blockedReason: null,
    warnings,
    needsSellConfirm,
    forcedSlippageBps,
    maxBuySol,
  };
}
