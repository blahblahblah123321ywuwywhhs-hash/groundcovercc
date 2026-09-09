import { DEMO_MINT } from "@/lib/demo/demo-coin";
import { getDemoHolders } from "@/lib/demo/holders";
import {
  fetchLiveHolderBubbles,
  type LiveHolderBubble,
} from "@/lib/holders/live-holders";

export async function fetchTokenHolderBubbles(mint: string): Promise<LiveHolderBubble[]> {
  const address = mint.trim();
  if (!address) return [];

  if (address === DEMO_MINT || address.startsWith("DEMO")) {
    return getDemoHolders().map((holder, index) => ({
      address: holder.address,
      label: holder.displayName,
      percent: holder.percentOfSupply,
      balance: holder.balanceTokens,
      category: holder.category,
      tokenAccounts: [holder.address],
    }));
  }

  return fetchLiveHolderBubbles(address);
}

export function topHolderConcentration(holders: LiveHolderBubble[]): {
  topHolderPct: number;
  top10Pct: number;
  topHolderAddress: string;
} {
  const topHolder = holders[0];
  const top10Pct = holders.slice(0, 10).reduce((sum, holder) => sum + holder.percent, 0);
  return {
    topHolderPct: topHolder?.percent ?? 0,
    top10Pct,
    topHolderAddress: topHolder?.address ?? "",
  };
}
