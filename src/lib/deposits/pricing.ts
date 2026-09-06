import "server-only";

import { LAMPORTS_PER_SOL } from "@solana/web3.js";

const SOL_COINGECKO_ID = "solana";
const QUOTE_TTL_MS = 5 * 60 * 1000;

let cachedQuote: { usd: number; fetchedAt: number } | null = null;

async function fetchSolUsdFromCoinGecko(): Promise<number> {
  const response = await fetch(
    `https://api.coingecko.com/api/v3/simple/price?ids=${SOL_COINGECKO_ID}&vs_currencies=usd`,
    { next: { revalidate: 60 } },
  );
  if (!response.ok) {
    throw new Error(`SOL price lookup failed (${response.status}).`);
  }
  const json = (await response.json()) as { solana?: { usd?: number } };
  const usd = json.solana?.usd;
  if (!usd || !Number.isFinite(usd) || usd <= 0) {
    throw new Error("SOL price lookup returned invalid data.");
  }
  return usd;
}

export async function getSolUsdRate(): Promise<number> {
  const now = Date.now();
  if (cachedQuote && now - cachedQuote.fetchedAt < QUOTE_TTL_MS) {
    return cachedQuote.usd;
  }

  const usd = await fetchSolUsdFromCoinGecko();
  cachedQuote = { usd, fetchedAt: now };
  return usd;
}

export async function quoteSolLamportsForUsd(amountUsdCents: number): Promise<{
  solUsdRate: number;
  amountSolLamports: number;
}> {
  const solUsdRate = await getSolUsdRate();
  const amountUsd = amountUsdCents / 100;
  const amountSol = amountUsd / solUsdRate;
  const amountSolLamports = Math.floor(amountSol * LAMPORTS_PER_SOL);
  if (amountSolLamports <= 0) {
    throw new Error("Deposit amount is too small for current SOL price.");
  }
  return { solUsdRate, amountSolLamports };
}
