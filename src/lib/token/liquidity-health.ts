import { FAN_MIN_LIQUIDITY_USD } from "@/lib/experience/fan-safety";

export type LiquidityHealthLevel = "healthy" | "moderate" | "thin" | "critical";

export interface LiquidityHealthReport {
  level: LiquidityHealthLevel;
  liquidityUsd: number;
  marketCapUsd: number;
  /** Pool depth as % of market cap (liquidity ÷ MC × 100). */
  liquidityToMcPct: number;
  headline: string;
  detail: string;
  fanTradeBlocked: boolean;
  /** 0–100 visual meter fill */
  meterPercent: number;
}

/** Liquidity ÷ MC thresholds (typical memecoin heuristics). */
const RATIO_HEALTHY_PCT = 3;
const RATIO_MODERATE_PCT = 1;
const RATIO_THIN_PCT = 0.3;

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function buildLiquidityHealthReport(params: {
  liquidityUsd: number;
  marketCapUsd: number;
}): LiquidityHealthReport {
  const { liquidityUsd, marketCapUsd } = params;
  const fanTradeBlocked = liquidityUsd > 0 && liquidityUsd < FAN_MIN_LIQUIDITY_USD;

  const liquidityToMcPct =
    marketCapUsd > 0 && liquidityUsd > 0
      ? (liquidityUsd / marketCapUsd) * 100
      : 0;

  if (liquidityUsd <= 0 || marketCapUsd <= 0) {
    return {
      level: "critical",
      liquidityUsd,
      marketCapUsd,
      liquidityToMcPct: 0,
      headline: "Pool depth unknown",
      detail:
        "We couldn't read live liquidity. Fan stacks may be blocked until the pool is confirmed.",
      fanTradeBlocked: true,
      meterPercent: 0,
    };
  }

  if (fanTradeBlocked || liquidityToMcPct < RATIO_THIN_PCT) {
    const meterPercent = clampPercent((liquidityToMcPct / RATIO_MODERATE_PCT) * 50);
    return {
      level: "critical",
      liquidityUsd,
      marketCapUsd,
      liquidityToMcPct,
      headline: fanTradeBlocked ? "Pool too thin for fan stacks" : "Very thin vs market cap",
      detail: fanTradeBlocked
        ? `Pool has about $${formatCompactUsd(liquidityUsd)} — below our $${(FAN_MIN_LIQUIDITY_USD / 1000).toFixed(0)}k fan safety floor. Degens can move price fast; we block fan trades until depth improves.`
        : `Only ${liquidityToMcPct.toFixed(2)}% of market cap is in the trade pool — hoarded supply + thin depth means chart moves exaggerate.`,
      fanTradeBlocked,
      meterPercent,
    };
  }

  if (liquidityToMcPct < RATIO_MODERATE_PCT) {
    return {
      level: "thin",
      liquidityUsd,
      marketCapUsd,
      liquidityToMcPct,
      headline: "Thin pool — price can jump",
      detail: `${liquidityToMcPct.toFixed(1)}% of market cap is liquid. Fans mostly hoard; degens trade against a smaller pool, so buys and sells hit harder.`,
      fanTradeBlocked: false,
      meterPercent: clampPercent((liquidityToMcPct / RATIO_MODERATE_PCT) * 65),
    };
  }

  if (liquidityToMcPct < RATIO_HEALTHY_PCT) {
    return {
      level: "moderate",
      liquidityUsd,
      marketCapUsd,
      liquidityToMcPct,
      headline: "Moderate depth",
      detail: `${liquidityToMcPct.toFixed(1)}% liquidity vs market cap — tradeable, but large sells or degen size can still wiggle the chart.`,
      fanTradeBlocked: false,
      meterPercent: clampPercent(65 + (liquidityToMcPct / RATIO_HEALTHY_PCT) * 25),
    };
  }

  return {
    level: "healthy",
    liquidityUsd,
    marketCapUsd,
    liquidityToMcPct,
    headline: "Healthy pool depth",
    detail: `${liquidityToMcPct.toFixed(1)}% of market cap sits in the pool — fans can stack without degens easily shaking every tick.`,
    fanTradeBlocked: false,
    meterPercent: clampPercent(90 + (liquidityToMcPct / 10) * 10),
  };
}

function formatCompactUsd(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1000)}k`;
  return String(Math.round(value));
}

export const LIQUIDITY_HEALTH_COLORS: Record<
  LiquidityHealthLevel,
  { bar: string; text: string; border: string; bg: string }
> = {
  healthy: {
    bar: "bg-emerald-400",
    text: "text-emerald-200",
    border: "border-emerald-500/25",
    bg: "bg-emerald-500/5",
  },
  moderate: {
    bar: "bg-sky-400",
    text: "text-sky-200",
    border: "border-sky-500/25",
    bg: "bg-sky-500/5",
  },
  thin: {
    bar: "bg-amber-400",
    text: "text-amber-200",
    border: "border-amber-500/25",
    bg: "bg-amber-500/5",
  },
  critical: {
    bar: "bg-rose-400",
    text: "text-rose-200",
    border: "border-rose-500/25",
    bg: "bg-rose-500/5",
  },
};
