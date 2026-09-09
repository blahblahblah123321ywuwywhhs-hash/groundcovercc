import { readJsonArray, writeJsonArray } from "@/lib/storage/json-file";

const FILE = "first-buys.json";

export interface FirstBuyRecord {
  mint: string;
  wallet: string;
  userId: string | null;
  serialNumber: number;
  signature: string;
  symbol: string;
  boughtAt: number;
}

export async function listAllFirstBuys(): Promise<FirstBuyRecord[]> {
  return readJsonArray<FirstBuyRecord>(FILE);
}

export async function listFirstBuysForMint(mint: string): Promise<FirstBuyRecord[]> {
  const rows = await readJsonArray<FirstBuyRecord>(FILE);
  return rows
    .filter((row) => row.mint === mint)
    .sort((a, b) => a.serialNumber - b.serialNumber);
}

export async function getFirstBuyForWallet(
  mint: string,
  wallet: string,
): Promise<FirstBuyRecord | null> {
  const rows = await readJsonArray<FirstBuyRecord>(FILE);
  return (
    rows.find((row) => row.mint === mint && row.wallet.toLowerCase() === wallet.toLowerCase()) ??
    null
  );
}

export async function countUniqueBuyers(mint: string): Promise<number> {
  const rows = await listFirstBuysForMint(mint);
  return new Set(rows.map((row) => row.wallet.toLowerCase())).size;
}

export async function registerFirstBuy(input: {
  mint: string;
  wallet: string;
  userId: string | null;
  signature: string;
  symbol: string;
}): Promise<{ record: FirstBuyRecord; isNew: boolean }> {
  const rows = await readJsonArray<FirstBuyRecord>(FILE);
  const existing = rows.find(
    (row) =>
      row.mint === input.mint && row.wallet.toLowerCase() === input.wallet.toLowerCase(),
  );
  if (existing) {
    return { record: existing, isNew: false };
  }

  const mintRows = rows.filter((row) => row.mint === input.mint);
  const serialNumber = mintRows.length + 1;
  const record: FirstBuyRecord = {
    mint: input.mint,
    wallet: input.wallet,
    userId: input.userId,
    serialNumber,
    signature: input.signature,
    symbol: input.symbol,
    boughtAt: Date.now(),
  };

  rows.push(record);
  await writeJsonArray(FILE, rows);
  return { record, isNew: true };
}
