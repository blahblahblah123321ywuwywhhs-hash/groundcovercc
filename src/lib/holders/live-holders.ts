import { PublicKey } from "@solana/web3.js";
import { getRpcConnection } from "@/lib/solana";
import type { HolderCategory } from "@/lib/demo/holders";

export interface LiveHolderBubble {
  address: string;
  label: string;
  percent: number;
  balance: number;
  category: HolderCategory;
}

function categorizeHolder(index: number, percent: number): HolderCategory {
  if (index === 0 || percent >= 8) return "whale";
  if (index < 3 && percent >= 3) return "sniper";
  if (percent >= 2) return "bundler";
  if (index >= 8) return "fan";
  return "lp";
}

export async function fetchLiveHolderBubbles(mint: string): Promise<LiveHolderBubble[]> {
  try {
    const connection = getRpcConnection();
    const mintKey = new PublicKey(mint);
    const largest = await connection.getTokenLargestAccounts(mintKey, "confirmed");
    const values = largest.value.filter((account) => account.uiAmount && account.uiAmount > 0);
    const total = values.reduce((sum, account) => sum + (account.uiAmount ?? 0), 0);
    if (total <= 0) return [];

    return values.slice(0, 12).map((account, index) => {
      const balance = account.uiAmount ?? 0;
      const percent = (balance / total) * 100;
      return {
        address: account.address.toBase58(),
        label: `Holder ${index + 1}`,
        percent,
        balance,
        category: categorizeHolder(index, percent),
      };
    });
  } catch {
    return [];
  }
}

export function getBubblemapsEmbedUrl(mint: string): string {
  return `https://app.bubblemaps.io/map?chain=solana&address=${encodeURIComponent(mint)}&limit=80`;
}

export function getBubblemapsPartnerUrl(mint: string): string {
  return `https://iframe.bubblemaps.io/map?chain=solana&address=${encodeURIComponent(mint)}`;
}
