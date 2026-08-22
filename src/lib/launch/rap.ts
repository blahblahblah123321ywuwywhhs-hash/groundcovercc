import { readJsonArray, writeJsonArray } from "@/lib/storage/json-file";

const RAP_FILE = "stack-exchange-rap.json";

/** Approximate SOL/USD for RAP math when live oracle is unavailable. */
export const RAP_SOL_PRICE_USD = 150;

export interface RapSnapshot {
  mint: string;
  rapUsdPerToken: number;
  rapSolPerToken: number;
  updatedAt: number;
  saleCount: number;
}

export async function getRapEntry(mint: string): Promise<RapSnapshot | null> {
  const rows = await readJsonArray<RapSnapshot>(RAP_FILE);
  return rows.find((row) => row.mint === mint) ?? null;
}

export async function getRapForMint(params: {
  mint: string;
  referencePriceUsd: number;
}): Promise<RapSnapshot> {
  const existing = await getRapEntry(params.mint);
  if (existing && existing.rapUsdPerToken > 0) return existing;

  const rapUsdPerToken = Math.max(params.referencePriceUsd, 0.00000001);
  const rapSolPerToken = rapUsdPerToken / RAP_SOL_PRICE_USD;
  const snapshot: RapSnapshot = {
    mint: params.mint,
    rapUsdPerToken,
    rapSolPerToken,
    updatedAt: Date.now(),
    saleCount: 0,
  };

  const rows = await readJsonArray<RapSnapshot>(RAP_FILE);
  const index = rows.findIndex((row) => row.mint === params.mint);
  if (index >= 0) {
    rows[index] = snapshot;
  } else {
    rows.push(snapshot);
  }
  await writeJsonArray(RAP_FILE, rows);
  return snapshot;
}

export async function recordRapSale(params: {
  mint: string;
  tokenAmount: string;
  solPaid: number;
}): Promise<RapSnapshot> {
  const amount = BigInt(params.tokenAmount);
  const solPerToken = params.solPaid / Number(amount);
  const rows = await readJsonArray<RapSnapshot>(RAP_FILE);
  const index = rows.findIndex((row) => row.mint === params.mint);

  const existing =
    index >= 0
      ? rows[index]
      : {
          mint: params.mint,
          rapUsdPerToken: solPerToken * RAP_SOL_PRICE_USD,
          rapSolPerToken: solPerToken,
          updatedAt: Date.now(),
          saleCount: 0,
        };

  const saleCount = existing.saleCount + 1;
  const rapSolPerToken =
    (existing.rapSolPerToken * existing.saleCount + solPerToken) / saleCount;
  const updated: RapSnapshot = {
    mint: params.mint,
    rapUsdPerToken: rapSolPerToken * RAP_SOL_PRICE_USD,
    rapSolPerToken,
    updatedAt: Date.now(),
    saleCount,
  };

  if (index >= 0) {
    rows[index] = updated;
  } else {
    rows.push(updated);
  }
  await writeJsonArray(RAP_FILE, rows);
  return updated;
}
