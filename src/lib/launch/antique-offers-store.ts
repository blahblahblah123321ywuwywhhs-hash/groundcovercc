import { readJsonArray, writeJsonArray } from "@/lib/storage/json-file";

const FILE = "antique-offers.json";

export interface AntiqueOffer {
  id: string;
  mint: string;
  sellerWallet: string;
  tokenAmount: string;
  askPriceSol: number;
  referencePriceUsd: number;
  note?: string;
  createdAt: number;
  status: "open" | "filled" | "cancelled";
}

export async function listOpenOffersForMint(mint: string): Promise<AntiqueOffer[]> {
  const rows = await readJsonArray<AntiqueOffer>(FILE);
  return rows
    .filter((row) => row.mint === mint && row.status === "open")
    .sort((a, b) => a.askPriceSol - b.askPriceSol);
}

export async function createAntiqueOffer(
  entry: Omit<AntiqueOffer, "id" | "createdAt" | "status">,
): Promise<AntiqueOffer> {
  const rows = await readJsonArray<AntiqueOffer>(FILE);
  const record: AntiqueOffer = {
    ...entry,
    id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    status: "open",
  };
  rows.push(record);
  await writeJsonArray(FILE, rows);
  return record;
}

export async function cancelAntiqueOffer(id: string, sellerWallet: string): Promise<boolean> {
  const rows = await readJsonArray<AntiqueOffer>(FILE);
  const index = rows.findIndex((row) => row.id === id && row.sellerWallet === sellerWallet);
  if (index < 0) return false;
  rows[index] = { ...rows[index], status: "cancelled" };
  await writeJsonArray(FILE, rows);
  return true;
}
