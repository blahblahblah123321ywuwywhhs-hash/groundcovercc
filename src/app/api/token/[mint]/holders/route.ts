import { NextRequest, NextResponse } from "next/server";
import { DEMO_MINT } from "@/lib/demo/demo-coin";
import { getDemoHolders } from "@/lib/demo/holders";
import {
  analyzeDemoHolderClusters,
  analyzeHolderClusters,
  type HolderClusterReport,
} from "@/lib/holders/cluster-analysis";
import { fetchLiveHolderBubbles } from "@/lib/holders/live-holders";
import { getRpcConnection } from "@/lib/solana";
import { jsonError, rateLimit, requireAuth } from "@/lib/security/api-guard";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ mint: string }> },
) {
  const authResult = await requireAuth();
  if (!authResult.ok) return authResult.response;

  const limited = rateLimit(request, authResult.session.userId, 60);
  if (limited) return limited;

  const { mint } = await context.params;
  const address = mint?.trim();
  if (!address) return jsonError("Missing mint address.");

  if (address === DEMO_MINT || address.startsWith("DEMO")) {
    const wave = Math.sin(Date.now() / 4000);
    const holders = getDemoHolders().map((holder, index) => ({
      address: holder.address,
      label: holder.displayName,
      percent: Math.max(holder.percentOfSupply + wave * (index % 2 === 0 ? 0.25 : -0.15), 0.1),
      balance: holder.balanceTokens,
      category: holder.category,
      tokenAccounts: [holder.address],
    }));

    const clusterReport: HolderClusterReport = analyzeDemoHolderClusters(
      holders.map((holder) => ({
        ownerWallet: holder.address,
        percent: holder.percent,
        balance: holder.balance,
      })),
    );

    return NextResponse.json({ holders, clusterReport, source: "demo" });
  }

  const holders = await fetchLiveHolderBubbles(address);
  let clusterReport: HolderClusterReport | null = null;

  if (holders.length > 0) {
    try {
      clusterReport = await analyzeHolderClusters(
        getRpcConnection(),
        holders.map((holder) => ({
          ownerWallet: holder.address,
          percent: holder.percent,
          balance: holder.balance,
        })),
      );
    } catch {
      clusterReport = null;
    }
  }

  return NextResponse.json({
    holders,
    clusterReport,
    source: holders.length > 0 ? "rpc" : "empty",
    bubblemapsUrl: `https://app.bubblemaps.io/map?chain=solana&address=${encodeURIComponent(address)}`,
  });
}
