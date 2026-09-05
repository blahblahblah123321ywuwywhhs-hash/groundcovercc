import type { NextRequest } from "next/server";
import { SOL_MINT } from "@/lib/constants";
import { buildTrustReport } from "@/lib/launch/trust";
import { getLaunchByMint } from "@/lib/launch/registry";
import {
  fanSlippageBps,
  maxFanBuySol,
  maxFanPriceImpactPct,
} from "@/lib/experience/fan-safety";
import type { MarketMode } from "@/lib/experience/market-modes";
import {
  FAN_SAFE_HEADER,
  FAN_SLIPPAGE_HEADER,
  MARKET_MODE_HEADER,
} from "@/lib/experience/fan-guardrail-headers";

export { FAN_SAFE_HEADER, MARKET_MODE_HEADER, FAN_SLIPPAGE_HEADER };

const LAMPORTS_PER_SOL = 1_000_000_000;

export function isFanSafeRequest(request: NextRequest): boolean {
  return request.headers.get(FAN_SAFE_HEADER) === "1";
}

export function resolveRequestMarketMode(request: NextRequest): MarketMode {
  const mode = request.headers.get(MARKET_MODE_HEADER);
  return mode === "chart" ? "chart" : "hoard";
}

export interface FanGuardValidation {
  ok: boolean;
  error?: string;
  status?: number;
}

export async function validateFanQuoteRequest(params: {
  inputMint: string;
  outputMint: string;
  amountLamports: string;
  slippageBps: number;
  marketMode: MarketMode;
  priceImpactPct?: number;
}): Promise<FanGuardValidation> {
  const maxSlippage = fanSlippageBps(params.marketMode);
  if (params.slippageBps > maxSlippage) {
    return {
      ok: false,
      status: 400,
      error: `Fan slippage cap is ${(maxSlippage / 100).toFixed(1)}%`,
    };
  }

  const maxImpact = maxFanPriceImpactPct(params.marketMode);
  if (params.priceImpactPct != null && params.priceImpactPct > maxImpact) {
    return {
      ok: false,
      status: 400,
      error: `Price impact too high (${params.priceImpactPct.toFixed(1)}%) for fan safety`,
    };
  }

  const isBuy = params.inputMint === SOL_MINT;
  const tokenMint = isBuy ? params.outputMint : params.inputMint;

  const launch = await getLaunchByMint(tokenMint);
  const trust = buildTrustReport({ launch, onChain: null });

  if (isBuy) {
    if (trust.level === "unverified") {
      return {
        ok: false,
        status: 403,
        error: "Fans can only stack verified artist launches",
      };
    }
    if (params.marketMode === "hoard" && trust.level === "caution") {
      return {
        ok: false,
        status: 403,
        error: "Stack market requires a fully verified launch",
      };
    }

    const solAmount = Number(params.amountLamports) / LAMPORTS_PER_SOL;
    const maxBuy = maxFanBuySol(params.marketMode, true);
    if (solAmount > maxBuy) {
      return {
        ok: false,
        status: 400,
        error: `Fan buy cap is ${maxBuy} SOL per trade`,
      };
    }
  }

  return { ok: true };
}

export async function validateFanSwapQuote(params: {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  slippageBps: number;
  marketMode: MarketMode;
  priceImpactPct: number;
}): Promise<FanGuardValidation> {
  return validateFanQuoteRequest({
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    amountLamports: params.inAmount,
    slippageBps: params.slippageBps,
    marketMode: params.marketMode,
    priceImpactPct: params.priceImpactPct,
  });
}
