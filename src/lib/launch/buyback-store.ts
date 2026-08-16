import { readJsonArray, writeJsonArray } from "@/lib/storage/json-file";

const FILE = "buyback-records.json";

export interface BuybackRecord {
  id: string;
  mint: string;
  artistUserId: string;
  artistWallet: string;
  solAmount: number;
  note?: string;
  status: "planned" | "executed";
  createdAt: number;
  executedAt?: number;
  txSignature?: string;
}

export async function listBuybacksForMint(mint: string): Promise<BuybackRecord[]> {
  const rows = await readJsonArray<BuybackRecord>(FILE);
  return rows.filter((row) => row.mint === mint).sort((a, b) => b.createdAt - a.createdAt);
}

export async function recordBuybackPlan(
  entry: Omit<BuybackRecord, "id" | "createdAt" | "status" | "executedAt">,
): Promise<BuybackRecord> {
  const rows = await readJsonArray<BuybackRecord>(FILE);
  const record: BuybackRecord = {
    ...entry,
    id: `buyback-${Date.now()}`,
    createdAt: Date.now(),
    status: "planned",
  };
  rows.push(record);
  await writeJsonArray(FILE, rows);
  return record;
}
