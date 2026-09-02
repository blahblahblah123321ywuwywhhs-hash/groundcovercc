import { JUPITER_QUOTE_API, JUPITER_SWAP_API } from "./constants";
import {
  getPlatformFeeAccount,
  getPlatformFeeBps,
  isPlatformFeeEnabled,
} from "./platform-fee";
import { parseNumber } from "./format";
import type { SwapQuote } from "./types";

export async function getSwapQuote(params: {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps?: number;
}): Promise<SwapQuote | null> {
  const { inputMint, outputMint, amount, slippageBps = 100 } = params;

  const url = new URL(JUPITER_QUOTE_API);
  url.searchParams.set("inputMint", inputMint);
  url.searchParams.set("outputMint", outputMint);
  url.searchParams.set("amount", amount);
  url.searchParams.set("slippageBps", String(slippageBps));

  if (isPlatformFeeEnabled()) {
    url.searchParams.set("platformFeeBps", String(getPlatformFeeBps()));
  }

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Quote request failed";
    throw new Error(
      message.includes("fetch failed") || message.includes("Failed to fetch")
        ? "Swap quote service unavailable. Try again in a moment."
        : message,
    );
  }

  if (!res.ok) return null;

  const json = await res.json();

  return {
    inputMint: json.inputMint,
    outputMint: json.outputMint,
    inAmount: json.inAmount,
    outAmount: json.outAmount,
    priceImpactPct: parseNumber(json.priceImpactPct),
    routePlan: json.routePlan ?? [],
    platformFee: json.platformFee ?? null,
  };
}

export async function buildSwapTransaction(params: {
  quoteResponse: SwapQuote;
  userPublicKey: string;
}): Promise<{ swapTransaction: string } | null> {
  const body: Record<string, unknown> = {
    quoteResponse: params.quoteResponse,
    userPublicKey: params.userPublicKey,
    wrapAndUnwrapSol: true,
    dynamicComputeUnitLimit: true,
    prioritizationFeeLamports: "auto",
  };

  if (isPlatformFeeEnabled()) {
    const feeAccount = getPlatformFeeAccount(params.quoteResponse.outputMint);
    if (feeAccount) {
      body.feeAccount = feeAccount;
    }
  }

  let res: Response;
  try {
    res = await fetch(JUPITER_SWAP_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Swap request failed";
    throw new Error(
      message.includes("fetch failed") || message.includes("Failed to fetch")
        ? "Swap service unavailable. Try again in a moment."
        : message,
    );
  }

  if (!res.ok) return null;

  return res.json();
}

export function toLamports(solAmount: string): string {
  const parsed = Number(solAmount);
  if (!Number.isFinite(parsed) || parsed <= 0) return "0";
  return String(Math.floor(parsed * 1e9));
}

export function fromRawAmount(raw: string, decimals = 9): number {
  return parseNumber(raw) / 10 ** decimals;
}
