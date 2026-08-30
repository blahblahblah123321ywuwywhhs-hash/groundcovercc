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
  payoutRef?: string;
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

export interface ArtistFeeAccrualSummary {
  artistUserId: string;
  artistWallet: string;
  unpaidLamports: number;
  accrualCount: number;
  mints: string[];
}

export async function listUnpaidAccrualSummaries(): Promise<ArtistFeeAccrualSummary[]> {
  const rows = await readJsonArray<GraduationFeeAccrual>(FILE);
  const unpaid = rows.filter((row) => !row.paidOutAt);
  const byArtist = new Map<string, ArtistFeeAccrualSummary>();

  for (const row of unpaid) {
    const key = row.artistUserId || row.artistWallet;
    const existing = byArtist.get(key) ?? {
      artistUserId: row.artistUserId,
      artistWallet: row.artistWallet,
      unpaidLamports: 0,
      accrualCount: 0,
      mints: [],
    };
    existing.unpaidLamports += Number(row.artistFeeAmount);
    existing.accrualCount += 1;
    if (!existing.mints.includes(row.mint)) existing.mints.push(row.mint);
    byArtist.set(key, existing);
  }

  return Array.from(byArtist.values()).sort((a, b) => b.unpaidLamports - a.unpaidLamports);
}

export async function listUnpaidAccruals(): Promise<GraduationFeeAccrual[]> {
  const rows = await readJsonArray<GraduationFeeAccrual>(FILE);
  return rows.filter((row) => !row.paidOutAt).sort((a, b) => b.accruedAt - a.accruedAt);
}

export async function markAccrualsPaidOut(params: {
  artistWallet: string;
  payoutRef?: string;
  paidOutAt?: number;
}): Promise<number> {
  const rows = await readJsonArray<GraduationFeeAccrual>(FILE);
  const paidOutAt = params.paidOutAt ?? Date.now();
  let count = 0;

  const next = rows.map((row) => {
    if (row.artistWallet !== params.artistWallet || row.paidOutAt) return row;
    count += 1;
    return { ...row, paidOutAt, payoutRef: params.payoutRef };
  });

  if (count > 0) await writeJsonArray(FILE, next);
  return count;
}

export interface PlatformFeeLedgerSummary {
  totalAccruals: number;
  platformShareLamports: number;
  artistShareLamports: number;
  unpaidArtistShareLamports: number;
  paidArtistShareLamports: number;
  last30DaysPlatformShareLamports: number;
  recentAccruals: GraduationFeeAccrual[];
}

export async function getPlatformFeeLedgerSummary(
  now = Date.now(),
): Promise<PlatformFeeLedgerSummary> {
  const rows = await readJsonArray<GraduationFeeAccrual>(FILE);
  const thirtyDaysAgo = now - 30 * 86_400_000;

  let platformShareLamports = 0;
  let artistShareLamports = 0;
  let unpaidArtistShareLamports = 0;
  let paidArtistShareLamports = 0;
  let last30DaysPlatformShareLamports = 0;

  for (const row of rows) {
    const platform = Number(row.platformFeeAmount);
    const artist = Number(row.artistFeeAmount);
    if (Number.isFinite(platform)) {
      platformShareLamports += platform;
      if (row.accruedAt >= thirtyDaysAgo) {
        last30DaysPlatformShareLamports += platform;
      }
    }
    if (Number.isFinite(artist)) {
      artistShareLamports += artist;
      if (row.paidOutAt) {
        paidArtistShareLamports += artist;
      } else {
        unpaidArtistShareLamports += artist;
      }
    }
  }

  return {
    totalAccruals: rows.length,
    platformShareLamports,
    artistShareLamports,
    unpaidArtistShareLamports,
    paidArtistShareLamports,
    last30DaysPlatformShareLamports,
    recentAccruals: [...rows].sort((a, b) => b.accruedAt - a.accruedAt).slice(0, 8),
  };
}
