import { readJsonArray, writeJsonArray } from "@/lib/storage/json-file";

const FILE = "graduation-fee-accruals.json";

export interface GraduationFeeAccrual {
  id: string;
  mint: string;
  artistWallet: string;
  artistUserId: string;
  signature: string;
  side: "buy" | "sell";
  feeMint: string;
  totalFeeAmount: string;
  artistFeeAmount: string;
  platformFeeAmount: string;
  accruedAt: number;
  paidOutAt?: number;
}

export async function recordGraduationFeeAccrual(
  entry: Omit<GraduationFeeAccrual, "id" | "accruedAt" | "paidOutAt">,
): Promise<GraduationFeeAccrual> {
  const rows = await readJsonArray<GraduationFeeAccrual>(FILE);
  const accruedAt = Date.now();
  const record: GraduationFeeAccrual = {
    ...entry,
    id: `${entry.signature.slice(0, 12)}-${accruedAt}`,
    accruedAt,
  };
  rows.push(record);
  await writeJsonArray(FILE, rows);
  return record;
}

export async function getArtistAccruedTotal(artistWallet: string): Promise<number> {
  const rows = await readJsonArray<GraduationFeeAccrual>(FILE);
  return rows
    .filter((row) => row.artistWallet === artistWallet && !row.paidOutAt)
    .reduce((sum, row) => sum + Number(row.artistFeeAmount), 0);
}

export async function listAccrualsForMint(mint: string): Promise<GraduationFeeAccrual[]> {
  const rows = await readJsonArray<GraduationFeeAccrual>(FILE);
  return rows.filter((row) => row.mint === mint).sort((a, b) => b.accruedAt - a.accruedAt);
}
